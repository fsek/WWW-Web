import "dart:convert";
import "dart:js_interop";
import "types.dart";

@JS("mooseGameBridge")
external _MooseGameBridge? get _bridge;

@JS()
@anonymous
extension type _MooseGameBridge._(JSObject _) implements JSObject {
  external JSPromise<JSString> getMe();
  external JSPromise updateMooseGameScore(JSNumber score);
  external JSPromise updateMooseGameName(JSString name);
  external JSPromise<JSString> getAllScores();
}

class MooseGameBridgeClient {
  MooseGameBridgeClient._internal();

  static final MooseGameBridgeClient _instance = MooseGameBridgeClient._internal();
  static MooseGameBridgeClient get instance => _instance;

  Future<GameScoreRead> getMe() async {
    final promise = _bridge?.getMe();
    if (promise == null) {
      throw StateError("mooseGameBridge is not available on window");
    }

    final jsonText = (await promise.toDart).toDart;
    final decoded = GameScoreRead.fromJson(jsonDecode(jsonText) as Map<String, dynamic>);

    return decoded;
  }

  Future<void> updateMooseGameScore(int gameScore) async {
    await _bridge?.updateMooseGameScore(gameScore.toJS).toDart;
  }

  Future<void> updateMooseGameName(String gameName) async {
    await _bridge?.updateMooseGameName(gameName.toJS).toDart;
  }

  Future<List<GameScoreRead>> getAllScores() async {
    final promise = _bridge?.getAllScores();
    if (promise == null) {
      throw StateError("mooseGameBridge is not available on window");
    }

    final jsonText = (await promise.toDart).toDart;
    final decoded = jsonDecode(jsonText) as List<dynamic>;

    return decoded
        .map((item) => GameScoreRead.fromJson(item as Map<String, dynamic>))
        .toList();
  }
}
