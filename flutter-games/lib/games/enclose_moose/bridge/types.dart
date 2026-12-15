/// EncloseMooseLevelRead
class EncloseMooseLevelRead {
  final int levelId;
  final DateTime releaseDate;
  final int? dayIndex;
  final String nameSv;
  final String nameEn;
  final String encodedGrid;
  final int wallBudget;
  final int? optimalScore;
  final List<int>? optimalSolution;
  final bool? optimalIsUnique;
  final EncloseMooseSubmissionRead? playerSubmission;
  final Map<String, int>? scoreDistribution;

  EncloseMooseLevelRead({
    required this.levelId,
    required this.releaseDate,
    required this.dayIndex,
    required this.nameSv,
    required this.nameEn,
    required this.encodedGrid,
    required this.wallBudget,
    this.optimalScore,
    this.optimalSolution,
    this.optimalIsUnique,
    this.playerSubmission,
    this.scoreDistribution,
  });

  factory EncloseMooseLevelRead.fromJson(Map<String, dynamic> json) {
    return EncloseMooseLevelRead(
      levelId: json["level_id"],
      releaseDate: DateTime.parse(json["release_date"]),
      dayIndex: json["day_index"],
      nameSv: json["name_sv"],
      nameEn: json["name_en"],
      encodedGrid: json["encoded_grid"],
      wallBudget: json["wall_budget"],
      optimalScore: json["optimal_score"],
      optimalSolution: (json["optimal_solution"] as List<dynamic>?)
          ?.map((e) => e as int)
          .toList(),
      optimalIsUnique: json["optimal_is_unique"],
      playerSubmission: json["player_submission"] != null
          ? EncloseMooseSubmissionRead.fromJson(
              json["player_submission"],
            )
          : null,
      scoreDistribution: (json["score_distribution"] as Map<String, dynamic>?)
          ?.map((key, value) => MapEntry(key, value as int)),
    );
  }

  Map<String, dynamic> toJson() => {
        "level_id": levelId,
        "release_date": releaseDate.toIso8601String(),
        "day_index": dayIndex,
        "name_sv": nameSv,
        "name_en": nameEn,
        "encoded_grid": encodedGrid,
        "wall_budget": wallBudget,
        "optimal_score": optimalScore,
        "optimal_solution": optimalSolution,
        "optimal_is_unique": optimalIsUnique,
        "player_submission": playerSubmission?.toJson(),
        "score_distribution": scoreDistribution,
      };
}

/// EncloseMooseSubmissionRead
class EncloseMooseSubmissionRead {
  final int levelId;
  final DateTime submissionTime;
  final int playerId;
  final int playerScore;
  final List<int> playerSolution;

  EncloseMooseSubmissionRead({
    required this.levelId,
    required this.submissionTime,
    required this.playerId,
    required this.playerScore,
    required this.playerSolution,
  });

  factory EncloseMooseSubmissionRead.fromJson(Map<String, dynamic> json) {
    return EncloseMooseSubmissionRead(
      levelId: json["level_id"],
      submissionTime: DateTime.parse(json["submission_time"]),
      playerId: json["player_id"],
      playerScore: json["player_score"],
      playerSolution: (json["player_solution"] as List<dynamic>)
          .map((e) => e as int)
          .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
        "level_id": levelId,
        "submission_time": submissionTime.toIso8601String(),
        "player_id": playerId,
        "player_score": playerScore,
        "player_solution": playerSolution,
      };
}