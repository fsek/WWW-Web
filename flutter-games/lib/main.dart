import "package:flutter/material.dart";
import "package:flutter_localizations/flutter_localizations.dart";
import "games/game_chooser_page.dart";
import "l10n/app_localizations.dart";
import "app_preferences.dart";
import "themes.dart";

void main() {
  runApp(const MyApp());
}

class MyApp extends StatefulWidget {
  const MyApp({super.key});

  @override
  State<MyApp> createState() => _MyAppState();
}

class _MyAppState extends State<MyApp> {
  final preferences = AppPreferences();

  @override
  void dispose() {
    preferences.dispose();

    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: preferences,
      builder: (context, _) {
        return MaterialApp(
          theme: themeF,
          darkTheme: themeFdark,
          themeMode: preferences.themeMode,
          localizationsDelegates: [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            AppLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          locale: preferences.locale,
          supportedLocales: [
            Locale("en"),
            Locale("sv"),
          ],
          home: GameChooserPage()
        );
      }
    );
  }


}
