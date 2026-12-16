# flutter-games

This is basically an isolated version of the games from the [F-guild mobile application](https://github.com/fsek/App2). The games are written in Flutter and I'm too lazy to rewrite them in React. Instead, the games are kept in Flutter and then built for web and copied into `../public/flutter-games/` alongside a bootstrap of Flutter. This is then run in `../src/components/FlutterGameHost.tsx`. This is pretty bad for performance!

## Re-building
If you make a change to the games, you will need to re-build the Flutter project and copy it over. I would do this by running
```sh
flutter build web --base-href /flutter-games/ && rm -rf ../public/flutter-games/* && cp -R build/web/* ../public/flutter-games/
```

## Bridging the gap
### App preferences
For some things, like theme and locale, the games need to read these from the rest of the website. They do this through AppPreferences in `lib/app_preferences.dart`. It reads these from LocalStorage and attaches an EventListener to listen for changes. These events need to be triggered from React by using `window.dispatchEvent`.

### API communication
The games also need to communicate to the backend. To avoid them having to handle their own API communication (especially auth), they instead use a bridge to React exposed on the window (`window.mooseGameBridge` and `window.encloseMooseBridge`). The library `dart:js_interop` makes this not too bad! Some schemas (types) that were needed are also defined manually. The two games have their own separate bridge. All of this is pretty sucky but was the best way I could think of.

## Notes and possible improvements
- Assets are a bit weird. When using `Image.asset`, everything works as expected and when `flutter build --base-href /flutter-games/` it prepends `/flutter-games/` to the paths. However when using `UrlSource` or `AssetSource`, like for audio assets, it does not prepend `/flutter-games/` and you need to do it manually. See `lib/games/enclose_moose/asset_handler.dart` for examples.
- The bridges don't really handle errors in a nice way. React will currently send the error detail as a string if it recieves an error. Dart then tries to read this as JSON and raise a `FormatException`. This could definitely be improved, perhaps by making React pass a JSON representation of the error and then having Dart check if what it recieved was an error or not.
- Font sizes are hardcoded. Makes it either look too big on mobile or too small on computer. Could do some dynamic sizing!
- Themes exist but aren't used in a lot of places. And the themes in Moose Game almost feel inverted? Might be worth looking into but doesn't really matter.
- I don't expect a lot of people to play these games on here so might not be worth your time. Please put them in Tappen though! (:
