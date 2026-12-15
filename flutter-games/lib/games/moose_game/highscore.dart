import 'package:flutter/material.dart';
import "bridge/moose_game_bridge.dart";
import 'bridge/types.dart';
import 'input_dialog.dart';

class HighscorePage extends StatefulWidget {
  @override
  _HighscorePageState createState() => _HighscorePageState();
}

class _HighscorePageState extends State<HighscorePage>
    with TickerProviderStateMixin {
  List<GameScoreRead> results = [];
  List<GameScoreRead> allScores = [];

  GameScoreRead? user;

  bool searchFocus = false;

  TextEditingController _controller = TextEditingController();

  @override
  void initState() {
    fetchScores();

    MooseGameBridgeClient.instance.getMe().then((userResponse) {
      user = userResponse;
      setState(() {});

      if (userResponse.gameName == "") {
        openNameInput();
      }
    });

    super.initState();
  }

  void fetchScores() {
    MooseGameBridgeClient.instance.getAllScores()
      .then((value) {
        setState(() {
          allScores = value;
          allScores.sort((a, b) => b.gameScore.compareTo(a.gameScore));
          results = allScores;
        });
      });
  }

  void openNameInput({bool shouldPopOnCancel = true}) async {
    String? enteredName = user!.gameName;
    do {
      enteredName = await inputDialog(
        context,
        "Enter a nickname (can be changed later)",
        "Name",
        shouldPopOnCancel,
        startText: enteredName!
      );
      if (enteredName == null) return;
      if (enteredName.isEmpty) continue;

      MooseGameBridgeClient.instance.updateMooseGameName(enteredName).then((_) {
        setState(() {
          user!.gameName = enteredName!;
        });
        fetchScores();
      });
    } while (enteredName.isEmpty);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: FocusScope.of(context).unfocus,
      child: Scaffold(
        appBar: AppBar(title: Text("Highscore!")),
        body: Column(
          children: [
            FocusScope(
              child: Focus(
                onFocusChange: (focus) {
                  setState(() {
                    searchFocus = focus;
                  });
                },
                child: TextField(
                  controller: _controller,
                  decoration: InputDecoration(
                      prefixIcon: searchFocus
                        ? IconButton(
                          icon: Icon(
                            Icons.arrow_back,
                            color: Theme.of(context).colorScheme.onSurface,
                          ),
                          onPressed: () => FocusScope.of(context).unfocus()
                        )
                        : Icon(
                          Icons.search,
                          color: Theme.of(context).colorScheme.onSurface,
                        ),
                      hintText: "Search",
                      hintStyle: TextStyle(
                        fontSize: 20,
                      ),
                      suffixIcon: _controller.text.length > 0
                        ? IconButton(
                          icon: const Icon(Icons.clear),
                          color: Theme.of(context).colorScheme.onSurface,
                          onPressed: () => setState(() {
                            _controller.clear();
                            FocusScope.of(context).unfocus();
                            results = allScores;
                          })
                        )
                        : const SizedBox.shrink()),
                  onChanged: (search) {
                    final searchTerms = search.toLowerCase().trim().split(new RegExp(r"\s+"));

                    setState(() {
                      results = allScores.where((test_person) {
                        return searchTerms.every((term) =>
                            test_person.gameName.toLowerCase().contains(term));
                      }).toList();
                    });
                  },
                ),
              )
            ),
            Expanded(
              child: results.length > 0
                ? ListView.builder(
                    itemCount: results.length,
                    itemBuilder: (BuildContext context, int index) {
                      final currentResult = results[index];
                      final isSelf = user != null && currentResult.gameName == user!.gameName && currentResult.gameScore == user!.gameScore;

                      return Card(
                        color: !isSelf ? null : Theme.of(context).primaryColor,
                        shape: ContinuousRectangleBorder(
                          side: const BorderSide(color: Color(0xFFf77e14))
                        ),
                        child: ListTile(
                          leading: allScores.indexOf(currentResult) < 3
                            ? _findMedal(allScores.indexOf(currentResult))
                            : Text("${allScores.indexOf(currentResult) + 1}."),
                          title: Text(
                            currentResult.gameName,
                            style: TextStyle(
                              fontSize: 20
                            )
                          ),
                          trailing: Text(
                            "${currentResult.gameScore}",
                            style: TextStyle(
                              fontSize: 20
                            )
                          ),
                          onTap: !isSelf ? null : () => openNameInput(shouldPopOnCancel: false)
                        )
                      );
                    },
                  )
                : const Center(child: Text('No items'))
            ),
          ]
        )
      )
    );
  }

  Image _findMedal(int index) {
    switch (index) {
      case 0:
        return Image(
          image: AssetImage("assets/imgs/moose_game/gold_medal.png"),
          width: 36
        );
      case 1:
        return Image(
          image: AssetImage("assets/imgs/moose_game/silver_medal.png"),
          width: 30
        );
      case 2:
        return Image(
          image: AssetImage("assets/imgs/moose_game/bronze_medal.png"),
          width: 25
        );
      default:
        throw new Exception("Bad index for medal image");
    }
  }
}
