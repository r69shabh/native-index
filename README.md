<div align="center">
  <img src="public/mark.svg" width="72" height="72" alt="">
  <h1>Native Index</h1>
  <p><strong>A free, open-source design library for Android.</strong></p>
  <p>Find real app screens, compare components, and follow the steps that connect them.</p>
  <p>
    <a href="https://github.com/r69shabh/native-index/actions/workflows/ci.yml"><img alt="Catalog checks" src="https://github.com/r69shabh/native-index/actions/workflows/ci.yml/badge.svg?branch=main"></a>
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-563286"></a>
    <a href="docs/mcp.md"><img alt="IDE integration via MCP" src="https://img.shields.io/badge/IDE-MCP-245e59"></a>
    <a href="https://buymeacoffee.com/r69shabh"><img alt="Buy Me a Coffee" src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&amp;logoColor=111111"></a>
  </p>
  <p>
    <a href="https://native-index-gilt.vercel.app/">Open Native Index</a> ·
    <a href="#take-a-tour">Take a tour</a> ·
    <a href="docs/catalog-coverage.md">Catalog coverage</a> ·
    <a href="#connect-your-ide">Connect your IDE</a> ·
    <a href="CONTRIBUTING.md">Contribute</a>
  </p>
</div>

## Take a tour

[![Play the Native Index walkthrough showing the library and a sample journal flow](docs/media/tour-poster.webp)](docs/media/native-index-tour.mp4)

[Watch the captioned walkthrough](docs/media/native-index-tour.mp4). The tour and screenshots below use original sample apps to show how the library works.

## Find the screen you’re looking for

Start with a specific problem, like finding a useful empty state or comparing ways to open a menu on Android. Explore by app, design family, category, or screen theme. Material You, Material 3, and Material 3 Expressive have their own labels so you can compare work from each family.

App captures link to their sources. Publisher artwork and images awaiting review have a separate source gallery so you can tell what you’re looking at. Save useful screens and flows in collections you can revisit in your browser.

![The Native Index Explore view with sample app cards, reference tabs, and the compact filter bar](docs/media/explore.webp)

## Study the component, then the whole interaction

**UI elements** isolates details such as navigation drawers, toolbars, and dialogs. Open a crop to see where it sits in the full screen and how it relates to the surrounding controls.

![The UI Elements inspector highlighting a floating toolbar in the full journal screen](docs/media/crop-context.webp)

**Flows** give you the order and context a single screenshot can’t show. Step through an interaction, read the action associated with each state, and jump straight to the moment you’re designing.

![The flow inspector showing the journal editor at step two of a three-step walkthrough](docs/media/flow-view.webp)

## Connect your IDE

Use the **design reference MCP** when you want your assistant to find Android examples while you work. It can look up an app, screen, component crop, or flow and give you the source to inspect.

Use the **contribution MCP** to prepare a reference for GitHub review. An IDE that supports MCP forms can collect the app, screenshot, and attribution details in a form. Other clients can collect those details in chat.

Browsing is free and open. To connect the MCP, sign in with GitHub or verified email and choose your client in **Settings → Set up MCP**. The [IDE setup guide](docs/mcp.md) covers Codex, Claude Desktop, Cursor, and VS Code.

## Help the library grow

One useful screenshot can fill a gap. You can [request a reference](https://github.com/r69shabh/native-index/issues/new?template=request.yml), [correct a catalog entry](https://github.com/r69shabh/native-index/issues/new?template=catalog.yml), or propose an app, flow, or component crop through a pull request. The [contribution guide](CONTRIBUTING.md) explains what evidence to include, and the [catalog audit](docs/catalog-audit.md) tracks the next capture priorities.

[Report a bug](https://github.com/r69shabh/native-index/issues/new?template=bug.yml) · [Join Discussions](https://github.com/r69shabh/native-index/discussions) · [Buy Rishabh a coffee](https://buymeacoffee.com/r69shabh)

## Project and credits

[Run the project locally](docs/setup.md#run-locally) · [Maintainer guide](docs/maintainers.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md)

[nyas1’s Material You app list](https://github.com/nyas1/Material-You-app-list) seeded the directory. References credit the app publishers and contributors, including media sourced through F-Droid, IzzyOnDroid, and upstream repositories. Native Index software is [MIT licensed](LICENSE). App interfaces, logos, screenshots, and fonts have [individual terms and credits](THIRD_PARTY.md).
