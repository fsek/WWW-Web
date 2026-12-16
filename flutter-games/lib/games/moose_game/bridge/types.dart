/// GameScoreRead
class GameScoreRead {
  String gameName;
  int gameScore;

  GameScoreRead({
    required this.gameName,
    required this.gameScore,
  });

  factory GameScoreRead.fromJson(Map<String, dynamic> json) {
    return GameScoreRead(
      gameName: json["moose_game_name"],
      gameScore: json["moose_game_score"],
    );
  }

  Map<String, dynamic> toJson() => {
    "moose_game_name": gameName,
    "moose_game_score": gameScore,
  };
}
