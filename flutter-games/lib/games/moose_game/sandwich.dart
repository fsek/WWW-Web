import 'package:vector_math/vector_math.dart';
import 'game_object.dart';
import 'game_theme.dart';

class Sandwich extends GameObject {
  Sandwich(double xPosition, double floorY)
      : super(Vector2(xPosition, floorY)) {
    sprite = pickupSprite;
  }

  @override
  void update(double deltaTime) {}
}
