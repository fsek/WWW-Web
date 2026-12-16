import "package:flutter/material.dart";
import "/l10n/app_localizations.dart";
import "helper_widgets/wiggling_widget.dart";
import "helper_widgets/outlined_text.dart";
import "helper_widgets/highlighted_text.dart";
import "helper_widgets/animated_thought_bubble.dart";
import "helper_widgets/animated_sprite.dart";
import "asset_handler.dart";
import "enclose_grid_tile.dart";

enum EncloseMoosePlaceholderReason {
  loading,
  noLevels,
  connectionError
}

class EncloseMooseGamePlaceholderPage extends StatefulWidget {
  const EncloseMooseGamePlaceholderPage({
    super.key,
    required this.reason
  });

  final EncloseMoosePlaceholderReason reason;

  @override
  _EncloseMooseGamePlaceholderState createState() => _EncloseMooseGamePlaceholderState();
}

class _EncloseMooseGamePlaceholderState extends State<EncloseMooseGamePlaceholderPage> with TickerProviderStateMixin {
  final _idleDuration = const Duration(milliseconds: 1000);
  late final _idleController = AnimationController(vsync: this)
    ..repeat(
      reverse: false,
      period: _idleDuration
    );

  @override
  void dispose() {
    _idleController.dispose();

    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(
        leading: WigglingWidget(
          controller: _idleController,
          child: const BackButton(
            color: Colors.white
          )
        ),

        title: Text.rich(
          TextSpan(
            children: "enclose.moose".characters.map((char) => WidgetSpan(
              child: WigglingWidget(
                controller: _idleController,
                child: OutlinedText(
                  text: char,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 45,
                    fontFamily: "Schoolbell"
                  )
                )
              )
            )).toList()
          ),
        )
      ),
      body: Stack(
        children: [
          SizedBox.expand(
            // child: Image.asset(
            //   backgroundImage,
            //   fit: BoxFit.fill
            // )
            child: Container(
              color: Color(0xFF014421)
            )
          ),

          Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Padding(
                padding: const EdgeInsets.all(5),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        WigglingWidget(
                          controller: _idleController,
                          child: IconButton(
                            onPressed: null,
                            icon: const Icon(Icons.calendar_month_rounded),
                            disabledColor: Colors.white
                          )
                        ),

                        Visibility(
                          visible: false,
                          maintainState: true,
                          maintainAnimation: true,
                          maintainSize: true,
                          child: IconButton(
                            onPressed: null,
                            icon: const Icon(Icons.leaderboard_outlined),
                            color: Colors.white
                          )
                        ),

                        Row(
                          children: [
                            WigglingWidget(
                              controller: _idleController,
                              child: IconButton(
                                onPressed: null,
                                icon: const Icon(Icons.chevron_left),
                                disabledColor: Colors.white
                              )
                            ),

                            WigglingWidget(
                              controller: _idleController,
                              child: OutlinedText(
                                text: "${t.encloseDay} ???",
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 25,
                                  fontFamily: "Schoolbell"
                                )
                              )
                            ),

                            WigglingWidget(
                              controller: _idleController,
                              child: IconButton(
                                onPressed: null,
                                icon: const Icon(Icons.chevron_right),
                                disabledColor: Colors.white
                              )
                            ),
                          ]
                        ),

                        WigglingWidget(
                          controller: _idleController,
                          child: IconButton(
                            onPressed: null,
                            icon: const Icon(Icons.restart_alt_outlined),
                            disabledColor: Colors.white
                          )
                        ),

                        WigglingWidget(
                          controller: _idleController,
                            child: IconButton(
                            onPressed: () {
                              showDialog(context: context, builder: _buildHelpDialog());
                            },
                            icon: const Icon(Icons.question_mark_outlined),
                            color: Colors.white
                          )
                        ),
                      ]
                    ),

                    WigglingWidget(
                      controller: _idleController,
                      child: OutlinedText(
                        text: "???",
                        style: const TextStyle(
                          color: Colors.yellow,
                          fontSize: 20,
                          fontFamily: "Schoolbell"
                        ),
                        textAlign: TextAlign.center,
                      )
                    ),
                  ]
                )
              ),

              Expanded(
                child: widget.reason == EncloseMoosePlaceholderReason.loading
                  ? Center(
                    child: CircularProgressIndicator(
                      color: Colors.white
                    )
                  )
                  : Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Center(
                        child: AnimatedSprite(
                          vsync: this,
                          idleFrames: AssetHandler.getIdleFrames(EncloseGridCellType.moose),
                          idleController: _idleController
                        )
                      ),

                      Center(
                        child: Transform.translate(
                          offset: const Offset(-15, -115),
                          child: SizedBox(
                            width: 200,
                            child: AnimatedThoughtBubble(
                              text: widget.reason == EncloseMoosePlaceholderReason.noLevels ? t.encloseNoLevels : t.encloseErrorLevels,
                              color: Colors.white.withAlpha(180),
                              idleController: _idleController
                            )
                          )
                        )
                      ),
                    ]
                  ),

                  // child: WigglingWidget(
                  //   controller: _idleController,
                  //   child: widget.noLevels
                  //   ? WigglingWidget(
                  //     controller: _idleController,
                  //     child: OutlinedText(
                  //       text: "No levels yet. Check back in later!",
                  //       style: const TextStyle(
                  //         color: Colors.white,
                  //         fontSize: 25,
                  //         fontFamily: "Schoolbell"
                  //       )
                  //     )
                  //   )
                  //   : CircularProgressIndicator(
                  //     color: Colors.white,
                  //   ),
                  // ),
              ),

              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.only(right: 15, left: 15, top: 10, bottom: 15),
                  child: Column(
                    spacing: 5,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        spacing: 3,
                        children: [
                          WigglingWidget(
                            controller: _idleController,
                            child: HighlightedText(
                              child: OutlinedText(
                                text: "${t.encloseWalls}: ?/?",
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 25,
                                  fontFamily: "Schoolbell"
                                )
                              )
                            )
                          ),

                          Visibility(
                            visible: false,
                            maintainState: true,
                            maintainAnimation: true,
                            maintainSize: true,
                            child: TextButton(
                              style: TextButton.styleFrom(
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(5),
                                )
                              ),
                              onPressed: null,
                              child: OutlinedText(
                                text: t.encloseSubmit,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 25,
                                  fontFamily: "Schoolbell"
                                )
                              )
                            )
                          ),

                          WigglingWidget(
                            controller: _idleController,
                            child: HighlightedText(
                              child: OutlinedText(
                                text: "${t.encloseScore}: ?",
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 25,
                                  fontFamily: "Schoolbell"
                                )
                              )
                            )
                          ),
                        ]
                      ),

                      Visibility(
                        visible: false,
                        maintainState: true,
                        maintainAnimation: true,
                        maintainSize: true,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          spacing: 3,
                          children: [
                            OutlinedButton.icon(
                              onPressed: null,
                              style: OutlinedButton.styleFrom(
                                backgroundColor: Color(0xFF15542D).withAlpha(200),  // Colors.black.withAlpha(55),
                                visualDensity: VisualDensity.compact
                              ),
                              label: OutlinedText(
                                text: "${t.encloseOptimal}: ?",
                                style: const TextStyle(
                                  // color: Colors.white,
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                  fontFamily: "Schoolbell"
                                )
                              ),
                              icon: const Icon(Icons.star_sharp)
                            ),

                            OutlinedButton.icon(
                              onPressed: null,
                              style: OutlinedButton.styleFrom(
                                backgroundColor: Color(0xFF15542D).withAlpha(200),  // Colors.black.withAlpha(55),
                                visualDensity: VisualDensity.compact
                              ),
                              label: OutlinedText(
                                text: "${t.encloseYourSolution}: ?",
                                style: const TextStyle(
                                  // color: Colors.white,
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                  fontFamily: "Schoolbell"
                                )
                              ),
                              icon: const Icon(Icons.keyboard_return_outlined)
                            ),
                          ]
                        )
                      ),
                    ]
                  )
                )
              )
            ]
          )
        ]
      )
    );
  }

  Widget Function(BuildContext) _buildHelpDialog() {
    return (context) {
      final t = AppLocalizations.of(context)!;

      return SimpleDialog(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.height
        ),
        contentPadding: const EdgeInsets.all(16),
        title: Text(
          t.encloseHowToPlay,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 25,
            fontFamily: "Schoolbell"
          )
        ),
        children: [
          Text(
            t.encloseInstruction,
            style: const TextStyle( 
              fontSize: 18,
              fontFamily: "Schoolbell"
            )
          ),
        ]
      );
    };
  }
}
