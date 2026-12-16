import "dart:convert";
import "dart:js_interop";
import "types.dart";

@JS("encloseMooseBridge")
external _EncloseMooseBridge? get _bridge;

@JS()
@anonymous
extension type _EncloseMooseBridge._(JSObject _) implements JSObject {
  external JSPromise<JSString>? getAllLevels();
  external JSPromise<JSString>? submitSolution(JSNumber levelId, JSArray<JSNumber> solution);
}

class EncloseMooseBridgeClient {
  EncloseMooseBridgeClient._internal();

  static final EncloseMooseBridgeClient _instance = EncloseMooseBridgeClient._internal();
  static EncloseMooseBridgeClient get instance => _instance;

  Future<List<EncloseMooseLevelRead>> getAllLevels() async {
    final promise = _bridge?.getAllLevels();
    if (promise == null) {
      throw StateError("encloseMooseBridge is not available on window");
    }

    final jsonText = (await promise.toDart).toDart;
    final decoded = jsonDecode(jsonText) as List<dynamic>;

    return decoded
        .map((item) => EncloseMooseLevelRead.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<EncloseMooseLevelRead> submitSolution(int levelId, List<int> solution) async {  // Could use a EncloseMooseLevelCreate but would just be extra steps
    final promise = _bridge?.submitSolution(levelId.toJS, solution.map((e) => e.toJS).toList().toJS);
    if (promise == null) {
      throw StateError("encloseMooseBridge is not available on window");
    }

    final jsonText = (await promise.toDart).toDart;
    final json = jsonDecode(jsonText) as Map<String, dynamic>;

    return EncloseMooseLevelRead.fromJson(json);
  }
}
