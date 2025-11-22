# Legal-Compliance-Assistant
Legal Compliance Assistant for Developers for Lauzhack 2025.

## Extension

### How to run?
Install the dependencies and then compile the extension from the `extension/` directory with:

```{bash}
npm install
npm run build
```

Open the `src/extension.ts` file, press `F5` to open the Extension Development Host. This new VS Code window includes the compiled extension.

Press `CTL + Shift + P ` and enter the extension command defined at `package.json`.

### How to contribute?
Add the logic inside the `extension/src/` directory. Make sure to change the `package.json` accordingly.

## Backend