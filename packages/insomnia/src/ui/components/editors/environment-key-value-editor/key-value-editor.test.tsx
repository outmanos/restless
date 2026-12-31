/**
 * @vitest-environment jsdom
 */
import type { EnvironmentKvPairData } from 'insomnia-data';
import { EnvironmentKvPairDataType } from 'insomnia-data';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EnvironmentKVEditor } from './key-value-editor';

// Every onChange an editor was ever given, so a test can fire an old one late, as the real
// editor's debounce does.
const { givenOnChange } = vi.hoisted(() => ({ givenOnChange: new Map<string, ((value: string) => void)[]>() }));

vi.mock('~/ui/components/.client/codemirror/one-line-editor', () => ({
  OneLineEditor: ({ id, defaultValue, onChange }: any) => {
    givenOnChange.set(id, [...(givenOnChange.get(id) || []), onChange]);
    return <input data-testid={id} defaultValue={defaultValue} onChange={e => onChange(e.target.value)} />;
  },
}));
vi.mock('~/ui/components/.client/codemirror/editor-state-cache', () => ({ purgeCachedEditorStates: vi.fn() }));
vi.mock('~/runtimes', () => ({
  getRuntime: () => ({
    crypto: {
      encryptSecretValue: async (value: string) => `encrypted:${value}`,
      decryptSecretValue: async (value: string) => {
        if (!value.startsWith('encrypted:')) {
          throw new Error('cannot decrypt');
        }
        return value.replace('encrypted:', '');
      },
    },
  }),
}));
vi.mock('~/common/utils/vault', () => ({ base64decode: () => ({ kty: 'oct' }) }));
vi.mock('../../modals/code-prompt-modal', () => ({ CodePromptModal: () => null }));
vi.mock('../../modals/ask-modal', () => ({ AskModal: () => null }));
vi.mock('../../modals', () => ({ showModal: vi.fn() }));

// Vitest compiles JSX to React.createElement, and the component does not import React.
Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });

const pair = (id: string, name: string, value: string): EnvironmentKvPairData => ({
  id,
  name,
  value,
  type: EnvironmentKvPairDataType.STRING,
  enabled: true,
  isConfidential: false,
});

// Rendered with react-dom directly, since @testing-library/react cannot resolve its dependencies here.
let container: HTMLDivElement;
let root: Root;
const render = (element: React.ReactElement) => act(() => root.render(element));
const editors = (cell: 'name' | 'value') => [
  ...container.querySelectorAll<HTMLInputElement>(`[data-testid^="environment-kv-editor-${cell}-"]`),
];
const type = (input: HTMLInputElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
const click = (label: string) => act(() => container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click());

describe('EnvironmentKVEditor', () => {
  // Each save is copied, as storing it would. The parent only passes data back when a test
  // rerenders, so everything before that happens while the save is still under way.
  let saves: EnvironmentKvPairData[][];
  const onChange = (pairs: EnvironmentKvPairData[]) => saves.push(structuredClone(pairs));
  const lastSave = () => saves.at(-1)!.map(({ name, value }) => [name, value]);

  beforeEach(() => {
    saves = [];
    givenOnChange.clear();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('keeps the name of a new row when its value is typed before the name is saved', () => {
    render(<EnvironmentKVEditor data={[]} onChange={onChange} />);
    type(editors('name')[0], 'token');
    type(editors('value')[0], 'abc');
    expect(lastSave()).toEqual([['token', 'abc']]);
  });

  it('keeps a value when a row is added before the value is saved', () => {
    render(<EnvironmentKVEditor data={[pair('a', 'token', '')]} onChange={onChange} />);
    type(editors('value')[0], 'abc');
    click('Add Row');
    expect(lastSave()).toEqual([
      ['token', 'abc'],
      ['', ''],
    ]);
  });

  it('keeps newer edits when an older save comes back', () => {
    render(<EnvironmentKVEditor data={[pair('a', 'one', '1')]} onChange={onChange} />);
    type(editors('value')[0], '2');
    type(editors('name')[0], 'renamed');
    render(<EnvironmentKVEditor data={saves[0]} onChange={onChange} />);
    click('Add Row');
    expect(lastSave()).toEqual([
      ['renamed', '2'],
      ['', ''],
    ]);
  });

  it('does not undo newer edits when an old editor callback fires late', () => {
    render(<EnvironmentKVEditor data={[]} onChange={onChange} />);
    const nameId = editors('name')[0].dataset.testid!;
    const oldOnChange = givenOnChange.get(nameId)![0];
    type(editors('name')[0], 'token');
    render(<EnvironmentKVEditor data={saves.at(-1)!} onChange={onChange} />);
    type(editors('value')[0], 'abc');
    act(() => oldOnChange('token'));
    expect(lastSave()).toEqual([['token', 'abc']]);
  });

  it('takes over changes made elsewhere', () => {
    render(<EnvironmentKVEditor data={[pair('a', 'one', '1')]} onChange={onChange} />);
    type(editors('value')[0], '2');
    render(<EnvironmentKVEditor data={saves[0]} onChange={onChange} />);
    render(<EnvironmentKVEditor data={[pair('b', 'pulled', '9')]} onChange={onChange} />);
    type(editors('value')[0], '10');
    expect(lastSave()).toEqual([['pulled', '10']]);
  });

  it('does not bring back a deleted row when its old callback fires late', () => {
    render(<EnvironmentKVEditor data={[pair('a', 'one', '1'), pair('b', 'two', '2')]} onChange={onChange} />);
    const oldOnChange = givenOnChange.get('environment-kv-editor-value-a')![0];
    // the second click confirms
    click('Delete Row');
    click('Delete Row');
    act(() => oldOnChange('late'));
    expect(lastSave()).toEqual([['two', '2']]);
  });

  it('never stores plain text in a row that became a secret', async () => {
    render(<EnvironmentKVEditor data={[pair('a', 'key', 'plain')]} onChange={onChange} vaultKey="key" isPrivate />);
    const oldOnChange = givenOnChange.get('environment-kv-editor-value-a')![0];
    click('Type Selection');
    await act(async () => document.querySelector<HTMLElement>('[role="menuitemradio"][aria-label="Secret"]')!.click());
    expect(saves.at(-1)?.[0].type).toBe(EnvironmentKvPairDataType.SECRET);
    act(() => oldOnChange('plain!'));
    expect(saves.at(-1)![0].value).toBe('encrypted:plain');
  });

  it('keeps a secret it could not decrypt when its empty cell loses focus', async () => {
    const secret = { ...pair('a', 'key', 'undecryptable'), type: EnvironmentKvPairDataType.SECRET };
    await act(async () =>
      root.render(<EnvironmentKVEditor data={[secret]} onChange={onChange} vaultKey="key" isPrivate />),
    );
    await act(async () => givenOnChange.get('environment-kv-editor-value-a')!.at(-1)!(''));
    expect(saves).toEqual([]);
  });
});
