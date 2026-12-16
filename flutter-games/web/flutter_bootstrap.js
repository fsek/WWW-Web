{{flutter_js}}
{{flutter_build_config}}

const hostElement = document.getElementById("flutter-game-host");
const gameConfig = {
  entrypointBaseUrl: "/flutter-games/",
  assetBase: "/flutter-games/",
  canvasKitBaseUrl: "/flutter-games/canvaskit/",
  hostElement: hostElement ?? undefined,
};

_flutter.loader.load({
  config: gameConfig,
  onEntrypointLoaded: async function (engineInitializer) {
    const appRunner = await engineInitializer.initializeEngine(gameConfig);
    await appRunner.runApp();
  },
});