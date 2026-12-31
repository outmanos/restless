import type { EnvironmentKvPairData } from 'insomnia-data';
import { EnvironmentKvPairDataType } from 'insomnia-data';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  type ButtonProps,
  DropIndicator,
  ListBox,
  ListBoxItem,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Toolbar,
  useDragAndDrop,
} from 'react-aria-components';

import { checkNestedKeys, ensureKeyIsValid } from '~/common/utils/environment-utils';
import { base64decode } from '~/common/utils/vault';
import { getRuntime } from '~/runtimes';
import { purgeCachedEditorStates } from '~/ui/components/.client/codemirror/editor-state-cache';
import { OneLineEditor, type OneLineEditorHandle } from '~/ui/components/.client/codemirror/one-line-editor';

import { generateId } from '../../../../common/misc';
import { PromptButton } from '../../base/prompt-button';
import { Icon } from '../../icon';
import { showModal } from '../../modals';
import { AskModal } from '../../modals/ask-modal';
import { CodePromptModal, type CodePromptModalHandle } from '../../modals/code-prompt-modal';
import { Tooltip } from '../../tooltip';
import { PasswordInput } from './password-input';

interface EditorProps {
  data: EnvironmentKvPairData[];
  onChange: (newPair: EnvironmentKvPairData[]) => void;
  vaultKey?: string;
  isPrivate?: boolean;
  textOnly?: boolean;
  disabled?: boolean;
}
const cellCommonStyle = 'h-full px-2 flex items-center';

const createNewPair = (enabled = true): EnvironmentKvPairData => ({
  id: generateId('envPair'),
  name: '',
  value: '',
  type: EnvironmentKvPairDataType.STRING,
  enabled,
  isConfidential: false,
});

// Add tab index -1 to button so that user can use tab navigation to editors
const ItemButton = (props: ButtonProps & { tabIndex?: number }) => {
  const { tabIndex, ...restProps } = props;
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (btnRef.current && typeof tabIndex === 'number') {
      // add tab index
      btnRef.current.tabIndex = tabIndex;
    }
  }, [tabIndex]);

  return <Button {...restProps} ref={btnRef} />;
};

export const EnvironmentKVEditor = ({
  data,
  onChange,
  vaultKey = '',
  isPrivate = false,
  textOnly = false,
  disabled = false,
}: EditorProps) => {
  // The persisted pairs (everything that lives in the data model and shows up in diffs).
  // Deduped by id - react-aria-components' ListBox keys rows by id, and two rows sharing
  // an id corrupts its internal collection (can hang the tab). Duplicate ids shouldn't occur,
  // but have been observed with corrupted/legacy persisted data, so guard against it here.
  const storedPairs: EnvironmentKvPairData[] = useMemo(() => {
    const byId = new Map<string, EnvironmentKvPairData>();
    data.forEach(pair => byId.set(pair.id, pair));
    return [...byId.values()];
    // Ensure same array data will not generate different kvPairs to avoid flash issue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(data)]);
  // The rows as the user last left them. Saving is asynchronous, so `data` lags behind while a
  // save is under way, and building the next edit on it would drop the previous one. Edits always
  // start from the ref, because editors can call back late with a handler from an older render.
  const [pairs, setPairs] = useState(storedPairs);
  const pairsRef = useRef(pairs);
  // Saves that have not come back through `data` yet, oldest first.
  const unconfirmedSaves = useRef<string[]>([]);
  useEffect(() => {
    const stored = JSON.stringify(storedPairs);
    if (stored === JSON.stringify(pairsRef.current)) {
      unconfirmedSaves.current = [];
      return;
    }
    const saveIndex = unconfirmedSaves.current.indexOf(stored);
    if (saveIndex !== -1) {
      // One of our own older saves; newer ones are still on their way.
      unconfirmedSaves.current.splice(0, saveIndex + 1);
      return;
    }
    // Changed elsewhere, such as by a Git pull or a script.
    unconfirmedSaves.current = [];
    pairsRef.current = storedPairs;
    setPairs(storedPairs);
  }, [storedPairs]);

  const savePairs = (newPairs: EnvironmentKvPairData[]) => {
    pairsRef.current = newPairs;
    unconfirmedSaves.current.push(JSON.stringify(newPairs));
    setPairs(newPairs);
    onChange(newPairs);
  };
  const blankNameEditorRef = useRef<OneLineEditorHandle | null>(null);
  const [autoFocusBlankRow, setAutoFocusBlankRow] = useState(!disabled);
  // The id for the trailing blank row is derived from the pairs (rather than held in state)
  // so it changes in the same render that turns the blank row into a real one - otherwise the
  // row the user just typed into would briefly belong to no list and flicker.
  // A fresh id is minted only once the previous one is committed (found in pairs) -
  // never reused, even after that row is later deleted. Reclaiming a freed numeric slot would
  // let a deleted row's id land back on the blank row, and since the row's key (and its
  // OneLineEditor's key) is derived from that id, React would reuse the deleted row's DOM/editor
  // instance instead of remounting it - leaving stale, uncommitted text on screen.
  const blankIdRef = useRef(generateId('envPair-blank'));
  const blankId = useMemo(() => {
    if (pairs.some(p => p.id === blankIdRef.current)) {
      blankIdRef.current = generateId('envPair-blank');
    }
    return blankIdRef.current;
  }, [pairs]);
  const blankPair: EnvironmentKvPairData = useMemo(
    () => ({
      id: blankId,
      name: '',
      value: '',
      type: EnvironmentKvPairDataType.STRING,
      enabled: true,
      isConfidential: false,
    }),
    [blankId],
  );
  // The blank row is purely visual - it is not persisted (so it never shows up in
  // diffs) until the user starts typing in it.
  const kvPairs: EnvironmentKvPairData[] = useMemo(() => [...pairs, blankPair], [pairs, blankPair]);
  const codeModalRef = useRef<CodePromptModalHandle>(null);

  const [kvPairError, setKvPairError] = useState<{ id: string; error: string }[]>([]);
  const [decryptedValues, setDecryptedValues] = useState<Record<string, string>>({});
  const symmetricKey = useMemo(() => (vaultKey === '' ? {} : base64decode(vaultKey, true)), [vaultKey]);

  const secretPairsKey = useMemo(
    () =>
      JSON.stringify(
        kvPairs.filter(p => p.type === EnvironmentKvPairDataType.SECRET).map(p => ({ id: p.id, value: p.value })),
      ),
    [kvPairs],
  );

  useEffect(() => {
    const secretPairs = kvPairs.filter(p => p.type === EnvironmentKvPairDataType.SECRET);
    if (secretPairs.length === 0 || Object.keys(symmetricKey).length === 0) {
      setDecryptedValues({});
      return;
    }
    let cancelled = false;
    Promise.all(
      secretPairs.map(async p => ({
        id: p.id,
        value: await getRuntime().crypto.decryptSecretValue(p.value, symmetricKey as JsonWebKey),
      })),
    )
      .then(results => {
        if (!cancelled) {
          setDecryptedValues(Object.fromEntries(results.map(r => [r.id, r.value])));
        }
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [secretPairsKey, symmetricKey, kvPairs]);

  const commonItemTypes = [
    {
      id: EnvironmentKvPairDataType.STRING,
      name: 'Text',
    },
  ];
  if (!textOnly) {
    commonItemTypes.push({
      id: EnvironmentKvPairDataType.JSON,
      name: 'JSON',
    });
  }
  const secretItemType = [{ id: EnvironmentKvPairDataType.SECRET, name: 'Secret' }];
  // Use private environment to store vault secrets if vault key is available
  const kvPairItemTypes = isPrivate && !!vaultKey ? commonItemTypes.concat(secretItemType) : commonItemTypes;

  const repositionInArray = (moveItems: string[], targetIndex: number) => {
    const removed = pairsRef.current.filter(pair => pair.id !== moveItems[0]);
    const itemToMove = pairsRef.current.find(pair => pair.id === moveItems[0]);
    if (itemToMove) {
      return [...removed.slice(0, targetIndex), itemToMove, ...removed.slice(targetIndex)];
    }
    return pairsRef.current;
  };

  const { dragAndDropHooks } = useDragAndDrop({
    getItems: keys => [...keys].map(key => ({ 'text/plain': key.toString() })),
    onReorder(e) {
      const moveItems = [...e.keys].map(key => key.toString());
      // The blank row is not a real pair, so it can't be reordered.
      if (moveItems.includes(blankId)) {
        return;
      }
      const targetIndex = pairsRef.current.findIndex(pair => pair.id === e.target.key.toString());
      savePairs(repositionInArray(moveItems, targetIndex === -1 ? pairsRef.current.length : targetIndex));
    },
    renderDragPreview(items) {
      const pair = kvPairs.find(pair => pair.id === items[0]['text/plain']) || createNewPair();
      const element = document.querySelector(`[data-key="${pair.id}"]`);

      return (
        <div
          className="flex h-(--line-height-sm) bg-(--color-bg) outline-hidden"
          style={{
            width: element?.clientWidth,
          }}
        >
          {renderPairItem(pair)}
        </div>
      );
    },
    renderDropIndicator(target) {
      return (
        <DropIndicator target={target} className="border-none! outline-1 outline-(--color-surprise) outline-solid" />
      );
    },
  });

  // Apply several property changes to one item with a single save. Type switches must use this:
  // emitting an intermediate pair (e.g. an encrypted value still typed as JSON) makes
  // getDataFromKVPair throw when it tries to JSON.parse that value.
  const handleItemPatch = (id: string, patch: Partial<EnvironmentKvPairData>) => {
    const current = pairsRef.current;
    if (current.some(p => p.id === id)) {
      // enable item since user modifies the item unless manual disable it
      savePairs(current.map(p => (p.id === id ? { ...p, enabled: true, ...patch } : p)));
    } else if (id === blankIdRef.current) {
      // Editing the blank row commits it as a real pair, and a fresh blank row takes its place.
      savePairs([...current, { ...blankPair, id, ...patch }]);
    }
    // Any other id is a deleted row whose editor called back late.
  };

  const handleItemChange = <K extends keyof EnvironmentKvPairData>(
    id: string,
    changedPropertyName: K,
    newValue: EnvironmentKvPairData[K],
  ) => {
    const item = pairsRef.current.find(p => p.id === id) || blankPair;
    // Editors also report on blur, without any edit. Don't save that: it would enable a disabled
    // row, or turn the empty blank row into a real one. The other properties are always
    // deliberate button/menu actions.
    const isNameOrValueChange = changedPropertyName === 'name' || changedPropertyName === 'value';
    if (isNameOrValueChange && item[changedPropertyName] === newValue) {
      return;
    }
    const patch: Partial<EnvironmentKvPairData> = { [changedPropertyName]: newValue };
    // update value to empty object json string when switch to json type and current value is empty string
    if (newValue === EnvironmentKvPairDataType.JSON && item.value.trim() === '') {
      patch.value = JSON.stringify({});
    }
    handleItemPatch(id, patch);
  };

  // A value belongs to the type it was typed as. An editor can call back late, after its row
  // changed type, and plain text must not end up stored in a secret row.
  const handleValueChange = (id: string, type: EnvironmentKvPairDataType, newValue: string) => {
    const item = pairsRef.current.find(p => p.id === id) || blankPair;
    if (item.type === type) {
      handleItemChange(id, 'value', newValue);
    }
  };

  const handleItemTypeChange = async (id: string, newType: EnvironmentKvPairDataType) => {
    const targetItem = kvPairs.find(pair => pair.id === id);
    if (targetItem) {
      const { type: originType, value: originValue } = targetItem;
      if (originType === newType) {
        return;
      }
      if (originType === EnvironmentKvPairDataType.SECRET) {
        const newTypeDisplayText = kvPairItemTypes.find(item => item.id === newType)?.name;
        // need confirm if user changes from secret type which will decrypt and reveal value;
        showModal(AskModal, {
          title: `Change from Secret to ${newTypeDisplayText}`,
          message:
            'This will make the value unmasked and unencrypted. Besides, none-secret item will not be wrapped with vault namespace when using as environment variable.',
          yesText: 'Change',
          noText: 'Cancel',
          onDone: async (yes: boolean) => {
            if (yes) {
              // decrypt and save the value
              const decryptedValue = await getRuntime().crypto.decryptSecretValue(
                originValue,
                symmetricKey as JsonWebKey,
              );
              handleItemPatch(id, {
                type: newType,
                isConfidential: true,
                // empty value is not valid JSON, use empty object instead
                value:
                  newType === EnvironmentKvPairDataType.JSON && decryptedValue.trim() === ''
                    ? JSON.stringify({})
                    : decryptedValue,
              });
            }
          },
        });
      } else if (newType === EnvironmentKvPairDataType.SECRET) {
        // encrypt value if set to secret type
        handleItemPatch(id, {
          type: newType,
          isConfidential: false,
          value: await getRuntime().crypto.encryptSecretValue(originValue, symmetricKey as JsonWebKey),
        });
      } else {
        handleItemChange(id, 'type', newType);
      }
    }
  };

  const handleAddItem = (id?: string) => {
    const newPair = createNewPair();
    const insertIdx = id ? pairsRef.current.findIndex(d => d.id === id) : pairsRef.current.length - 1;
    const next = [...pairsRef.current];
    next.splice(insertIdx === -1 ? next.length : insertIdx + 1, 0, newPair);
    savePairs(next);
  };

  const handleDeleteItem = (id: string) => {
    // Drop the deleted row's cached undo history (keyed on the pair id) so its
    // ephemeral entries don't linger in the shared cache.
    purgeCachedEditorStates(key => key.includes(id));
    savePairs(pairsRef.current.filter(d => d.id !== id));
  };

  const checkValidJSONString = (input: string) => {
    try {
      JSON.parse(input);
      return true;
    } catch {
      return false;
    }
  };

  const renderPairItem = (kvPair: EnvironmentKvPairData) => {
    const { id, name, value, type, enabled = false, isConfidential = false } = kvPair;
    const isBlank = id === blankId;
    const itemIndex = kvPairs.findIndex(pair => pair.id === id);
    const itemError = kvPairError.find(p => p.id === id);
    const hasItemWithSameNameAfter =
      name !== '' && kvPairs.slice(itemIndex + 1).some(pair => pair.name.trim() === name.trim() && pair.enabled);
    // secret value is encrypted, check its decrypted value instead (undefined until decrypted)
    const valueForTypeCheck = type === EnvironmentKvPairDataType.SECRET ? decryptedValues[id] : value;
    const canSwitchToJSON =
      valueForTypeCheck !== undefined && (valueForTypeCheck.trim() === '' || checkValidJSONString(valueForTypeCheck));
    return (
      <>
        {!disabled && (
          <div
            slot="drag"
            className={`${cellCommonStyle} flex w-6 shrink-0 items-center justify-end border-r-0 border-l`}
            style={{ padding: 0 }}
          >
            <Icon icon="grip-vertical" className={`mr-1 ${isBlank ? 'invisible' : 'cursor-grab'}`} />
          </div>
        )}
        <div className={`${cellCommonStyle} relative flex h-full w-[30%] grow pl-1`}>
          <OneLineEditor
            ref={el => {
              if (isBlank) {
                blankNameEditorRef.current = el;
              }
            }}
            id={`environment-kv-editor-name-${id}`}
            historyKey={`environment-kv-editor-name-${id}`}
            placeholder={'Input Name'}
            defaultValue={name}
            readOnly={!enabled || disabled}
            autoFocus={isBlank && autoFocusBlankRow}
            onAutoFocus={isBlank ? () => setAutoFocusBlankRow(false) : undefined}
            onChange={newName => {
              // check filed names for invalid '$' for '.' sign
              const error = ensureKeyIsValid(newName, true);
              if (error) {
                if (itemError) {
                  setKvPairError(kvPairError.map(p => (p.id === id ? { id, error } : p)));
                } else {
                  setKvPairError([...kvPairError, { id, error }]);
                }
              } else {
                if (itemError) {
                  setKvPairError(kvPairError.filter(p => p.id !== id));
                }
                handleItemChange(id, 'name', newName);
              }
            }}
          />
          {itemError && (
            <Tooltip message={itemError.error} delay={200}>
              <i className="fa fa-exclamation-circle text-(--color-danger)" />
            </Tooltip>
          )}
          {hasItemWithSameNameAfter && (
            <Tooltip message={`Duplicate name: ${name}. Only the last item with same name will be used.`} delay={200}>
              <i className="fa fa-exclamation-circle text-(--color-warning)" />
            </Tooltip>
          )}
        </div>
        <div className={`${cellCommonStyle} relative w-[50%]`}>
          {type === EnvironmentKvPairDataType.STRING &&
            (isConfidential ? (
              <PasswordInput
                itemId={id}
                enabled={enabled && !disabled}
                placeholder="Input Value"
                value={value.toString()}
                onChange={newValue => handleValueChange(id, type, newValue)}
              />
            ) : (
              <OneLineEditor
                id={`environment-kv-editor-value-${id}`}
                historyKey={`environment-kv-editor-value-${id}`}
                placeholder={'Input Value'}
                defaultValue={value.toString()}
                readOnly={!enabled || disabled}
                onChange={newValue => handleValueChange(id, type, newValue)}
              />
            ))}
          {type === EnvironmentKvPairDataType.JSON && (
            <ItemButton
              className="flex w-full flex-1 items-center justify-center gap-2 overflow-hidden rounded-xs px-2 py-1 text-sm text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset aria-pressed:bg-(--hl-sm)"
              tabIndex={-1}
              isDisabled={!enabled || disabled}
              onPress={() => {
                if (codeModalRef.current) {
                  const modalRef = codeModalRef.current;
                  modalRef.setError('');
                  modalRef.show({
                    submitName: 'Done',
                    title: `Edit ${name} value`,
                    defaultValue: value.toString(),
                    mode: 'application/json',
                    onChange: (value: string) => {
                      modalRef.setError('');
                      try {
                        const err = checkNestedKeys(JSON.parse(value));
                        if (err) {
                          modalRef.setError(err);
                        } else {
                          handleValueChange(id, type, value);
                        }
                      } catch (error) {
                        modalRef.setError(error.message);
                      }
                    },
                    hideMode: true,
                  });
                }
              }}
            >
              <i className="fa fa-pencil-square-o space-right" aria-label="Edit JSON" />
              Click to Edit
            </ItemButton>
          )}
          {type === EnvironmentKvPairDataType.SECRET && (
            <PasswordInput
              itemId={id}
              enabled={enabled && !disabled}
              placeholder="Input Secret"
              value={decryptedValues[id] ?? ''}
              onChange={async newValue => {
                // The cell is empty until the secret is decrypted, or when it can't be. Losing focus
                // then must not overwrite the secret with nothing.
                if (newValue === '' && decryptedValues[id] === undefined) {
                  return;
                }
                const encryptedValue = await getRuntime().crypto.encryptSecretValue(
                  newValue,
                  symmetricKey as JsonWebKey,
                );
                handleValueChange(id, type, encryptedValue);
              }}
            />
          )}
        </div>
        <div className={`${cellCommonStyle} w-10`}>
          {type !== EnvironmentKvPairDataType.SECRET && (
            <Tooltip
              message={isConfidential ? 'Mark variable as not confidential' : 'Mark variable as confidential'}
              delay={200}
            >
              <ItemButton
                className="flex aspect-square h-7 items-center justify-center rounded-xs text-sm text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset aria-pressed:bg-(--hl-sm)"
                tabIndex={-1}
                aria-label={isConfidential ? 'Mark variable as not confidential' : 'Mark variable as confidential'}
                aria-pressed={isConfidential}
                isDisabled={disabled}
                onPress={() => handleItemChange(id, 'isConfidential', !isConfidential)}
              >
                <Icon
                  icon={isConfidential ? 'lock' : 'unlock'}
                  className={isConfidential ? 'text-(--color-warning)' : undefined}
                />
              </ItemButton>
            </Tooltip>
          )}
        </div>
        <div className={`${cellCommonStyle} w-32`}>
          <MenuTrigger>
            <ItemButton
              className="flex w-full flex-1 items-center justify-between rounded-xs px-(--padding-sm) py-1 text-sm font-bold text-(--color-font) hover:bg-(--hl-xs) aria-pressed:bg-(--hl-sm)"
              tabIndex={-1}
              aria-label="Type Selection"
              isDisabled={disabled}
            >
              <span className="flex items-center justify-center gap-2 truncate">
                {kvPairItemTypes.find(t => t.id === type)?.name}
              </span>
              <Icon icon="caret-down" />
            </ItemButton>
            <Popover className="border-solid border-(--hl-sm) bg-(--color-bg) shadow-lg">
              <Menu
                aria-label="environment-kv-editor-type-selector"
                selectionMode="single"
                selectedKeys={[type]}
                // Only valid json string or empty string allowed to convert to JSON type
                disabledKeys={canSwitchToJSON ? [] : [EnvironmentKvPairDataType.JSON]}
                items={kvPairItemTypes}
              >
                {item => (
                  <MenuItem
                    key={item.id}
                    id={item.id}
                    className="react-aria-ListBoxItem flex h-(--line-height-xs) w-full items-center gap-2 bg-transparent pr-(--padding-xl) pl-(--padding-sm) text-sm whitespace-nowrap text-(--color-font) transition-colors hover:bg-(--hl-sm) focus:bg-(--hl-xs) focus:outline-hidden aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-(--hl-lg) aria-selected:font-bold"
                    aria-label={item.name}
                    onAction={() => handleItemTypeChange(id, item.id)}
                  >
                    {({ isSelected }) => (
                      <>
                        <span>{item.name}</span>
                        {isSelected && <Icon icon="check" className="justify-self-end text-(--color-success)" />}
                      </>
                    )}
                  </MenuItem>
                )}
              </Menu>
            </Popover>
          </MenuTrigger>
        </div>
        <div className={`${cellCommonStyle} w-20`}>
          <ItemButton
            className="flex aspect-square h-7 items-center justify-center rounded-xs text-sm text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset"
            tabIndex={-1}
            aria-label={enabled ? 'Disable Row' : 'Enable Row'}
            isDisabled={disabled}
            onPress={() => handleItemChange(id, 'enabled', !enabled)}
          >
            <Icon icon={enabled ? 'check-square' : 'square'} />
          </ItemButton>
          <PromptButton
            className="flex aspect-square h-7 items-center justify-center rounded-xs text-sm text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset disabled:opacity-50 aria-pressed:bg-(--hl-sm)"
            fullWidth
            confirmMessage=""
            doneMessage=""
            ariaLabel="Delete Row"
            tabIndex={-1}
            // The blank row is never part of pairs, so deleting it can never do
            // anything — always disable it rather than leave a delete button that silently
            // no-ops when clicked and confirmed.
            disabled={disabled || isBlank}
            onClick={() => handleDeleteItem(id)}
          >
            <Icon icon="trash-can" />
          </PromptButton>
        </div>
      </>
    );
  };

  return (
    <div
      className="flex h-full min-w-max flex-col overflow-hidden"
      // Clicking anywhere on the blank row drops the cursor into its name editor so the
      // user can immediately start typing, unless they clicked directly on an editor or
      // control.
      onClick={event => {
        const target = event.target as HTMLElement;
        if (target.closest('.editor--single-line') || target.closest('button')) {
          return;
        }
        if ((target.closest('[data-key]') as HTMLElement | null)?.dataset.key === blankId) {
          blankNameEditorRef.current?.focusEnd();
        }
      }}
    >
      <Toolbar className="content-box z-10 flex h-(--line-height-sm) shrink-0 bg-(--color-bg) text-(--font-size-sm)">
        <Button
          className="flex h-full items-center justify-center gap-2 px-4 py-1 text-xs text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset aria-pressed:bg-(--hl-sm)"
          aria-label="Add Row"
          isDisabled={disabled}
          onPress={() => {
            handleAddItem();
          }}
        >
          <Icon icon="plus" /> Add
        </Button>
        <PromptButton
          disabled={disabled || pairs.length === 0}
          onClick={() => {
            savePairs([]);
          }}
          ariaLabel="Delete All"
          className="flex h-full items-center justify-center gap-2 px-4 py-1 text-xs text-(--color-font) ring-1 ring-transparent transition-all hover:bg-(--hl-xs) focus:ring-(--hl-md) focus:ring-inset aria-pressed:bg-(--hl-sm)"
        >
          <Icon icon="trash-can" />
          <span>Delete all</span>
        </PromptButton>
      </Toolbar>
      <ListBox
        aria-label="Environment Key Value Pair"
        selectionMode="none"
        disallowTypeAhead
        dragAndDropHooks={dragAndDropHooks}
        dependencies={[kvPairError, pairs, symmetricKey, blankId, decryptedValues]}
        className="h-full w-full overflow-y-auto p-(--padding-sm)"
        items={kvPairs}
      >
        {kvPair => {
          const { id, name, enabled } = kvPair;
          return (
            <ListBoxItem
              key={id}
              id={id}
              textValue={`environment-item-${name || id}`}
              style={{ opacity: enabled ? '1' : '0.4' }}
              className={'flex h-(--line-height-sm) w-full focus:outline-hidden'}
            >
              {renderPairItem(kvPair)}
            </ListBoxItem>
          );
        }}
      </ListBox>
      <CodePromptModal ref={codeModalRef} />
    </div>
  );
};
EnvironmentKVEditor.displayName = 'EnvironmentKeyValueEditor';
