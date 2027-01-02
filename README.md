<p align="center"><img src="packages/insomnia/src/icons/icon.svg" alt="" width="128"></p>

<h1 align="center">restless</h1>

<p align="center">
  <a href="https://github.com/outmanos/restless/releases/latest"><img src="https://img.shields.io/github/v/release/outmanos/restless.svg?color=7c6cf0" alt="release"></a>
  <a href="https://github.com/outmanos/restless/actions/workflows/ci.yml"><img src="https://github.com/outmanos/restless/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/outmanos/restless.svg" alt="license"></a>
</p>

<p align="center">
  <a href="https://github.com/outmanos/restless/releases/latest"><img src="https://img.shields.io/badge/Windows-installer-7c6cf0" alt="Windows installer"></a>
  <a href="https://github.com/outmanos/restless/releases/latest"><img src="https://img.shields.io/badge/macOS-Apple_Silicon,_unsigned-7c6cf0" alt="macOS Apple Silicon, unsigned"></a>
  <a href="https://github.com/outmanos/restless/releases/latest"><img src="https://img.shields.io/badge/Linux-AppImage,_deb,_rpm-7c6cf0" alt="Linux AppImage, deb, rpm"></a>
  <a href="https://github.com/outmanos/restless/wiki/Installation#arch-cachyos-and-manjaro"><img src="https://img.shields.io/badge/Arch-PKGBUILD-7c6cf0" alt="Arch, CachyOS, Manjaro"></a>
  <a href="https://github.com/outmanos/restless/wiki/Command-Line"><img src="https://img.shields.io/badge/Command_line-rl-7c6cf0" alt="Command line rl"></a>
</p>

restless is an Unkonged [Insomnia](https://github.com/Kong/insomnia): an offline-first, modern and up to date API client
for GraphQL, REST, WebSockets, Server-Sent Events (SSE), gRPC and Socket.IO. It requires **no account** and has **zero telemetry**.

![restless sending a request](docs/wiki/images/request.png)

This fork was inspired by the original Insomnium, which was unfortunately nuked. You can read
[its backstory here](docs/insomnium/README.md).

Read about the story behind restless [here](https://blog.outmanos.com/posts/the-api-client-cycle/).

With restless you can:

- **Work offline** with every core feature and no login.
- **Keep your data in plain files** with `File > Open Folder…`, which stores collections as YAML in a Git repository.
  Commits, branches and history work with no remote or account.
- **Debug APIs** with OAuth 1 and 2, Digest, NTLM, AWS IAM, Hawk, Netrc, ASAP and more.
- **Design APIs** with the OpenAPI editor, visual preview and Spectral linting.
- **Test APIs** with scripts, test suites and the collection runner.
- **Mock APIs** with a self-hosted mock server.
- **Build CI/CD pipelines** with the `rl` CLI.
- **Extend it** with plugins and themes. Supports Insomnia's [plugins](https://insomnia.rest/plugins) and [themes](https://insomnia.rest/plugins?category=themes).

Everything that needs an outside service is off until you enable it:

- **GitHub and GitLab sign-in**, using your own OAuth apps. Access tokens work without it.
- **AI features and the MCP client**, using your own API key or a local server.
- **Secret managers**: HashiCorp Vault, AWS Secrets Manager and GCP Secret Manager.

The goal is to be feature complete with both Insomnia and Bruno. Guides are in the [wiki](https://github.com/outmanos/restless/wiki), and progress is tracked in the [roadmap](ROADMAP.md).

restless is an independent fork under the Apache-2.0 license and is not affiliated with Kong.

## Install

Download the latest version from [GitHub Releases](https://github.com/outmanos/restless/releases/latest).

| Platform                | Download                  |
| ----------------------- | ------------------------- |
| Windows                 | `.exe` installer          |
| macOS (Apple Silicon)   | `.dmg`                    |
| Any Linux               | `.AppImage` or `.tar.gz`  |
| Debian, Ubuntu, Mint    | `.deb`                    |
| Fedora, RHEL, openSUSE  | `.rpm`                    |
| Arch, CachyOS, Manjaro  | `PKGBUILD`, see below     |

Windows and macOS builds are not signed yet, so you may see a warning on first launch.

On Arch, CachyOS and Manjaro, this builds a package from the latest release and installs it:

```bash
cd "$(mktemp -d)" && curl -fsSLO https://github.com/outmanos/restless/releases/latest/download/PKGBUILD && makepkg -si
```

restless will also be in the AUR once account registrations reopen. winget, Homebrew, Flathub and Snap are planned.

## Bugs and Feature Requests

Have a bug or a feature request? First, read the
[issue guidelines](CONTRIBUTING.md#using-the-issue-tracker) and search for existing and closed issues. If your problem or idea is not addressed yet, [please open a new issue](https://github.com/outmanos/restless/issues).

Maintainers track larger internal work in the [ticket backlog](docs/tickets/INDEX.md).


## Contributing

Please read through our [contributing guidelines](CONTRIBUTING.md) and [Kind Communication Guidelines](CODE_OF_CONDUCT.md). Included are directions for opening issues, coding standards, and notes on development.

## Develop restless

Development on restless can be done on Mac, Windows, or Linux as long as you have [Node.js](https://nodejs.org) and [Git](https://git-scm.com/). See the `.nvmrc` file located in the project for the correct Node version.

<details>
<summary>Initial Dev Setup</summary>

This repository is structured as a monorepo and contains many Node.JS packages. Each package has its own set of commands, but the most common commands are available from the root [`package.json`](package.json) and can be accessed using the `npm run …` command. Here are the only three commands you should need to start developing on the app.

```shell
# Install and Link Dependencies
npm i

# Run Lint
npm run lint

# Run type checking
npm run type-check

# Run Tests
npm test

# Start App with Live Reload
npm run dev

# Start App with both renderer process live reload and main process auto restart
npm run dev:autoRestart
```

### Linux

If you are on Linux, you may need to install the following supporting packages:

<details>
<summary>Ubuntu/Debian</summary>

```shell
# Update library
sudo apt-get update

# Install font configuration library & support
sudo apt-get install libfontconfig-dev
```

</details>

<details>
<summary>Arch Linux</summary>

```shell
# Install build tools, libcurl and font configuration library
sudo pacman -S --needed base-devel curl fontconfig
```

</details>

<details>
<summary>Fedora</summary>

```shell
# Install libcurl for node-libcurl
sudo dnf install libcurl-devel
```

</details>

Also on Linux, if Electron is failing during the install process, run the following

```shell
# Clear Electron install conflicts
rm -rf ~/.cache/electron
```

### Windows

If you are on Windows and have problems, you may need to install [Windows Build Tools](https://github.com/felixrieseberg/windows-build-tools)

</details>

<details>
<summary>Editor Requirements</summary>

You can use any editor you'd like, but make sure to have support/plugins for the following tools:

- [ESLint](http://eslint.org/) - For catching syntax problems and common errors
- [JSX Syntax](https://facebook.github.io/react/docs/jsx-in-depth.html) - For React components

</details>

## Develop the CLI

- `npm i`
- Start the compiler in watch mode: `npm run inso-start`
- Run: `./packages/insomnia-inso/bin/inso -v`

## Plugins

restless loads Insomnia plugins. Install one by its npm package name in `Preferences > Plugins`.

## License

[Apache-2.0](LICENSE)
