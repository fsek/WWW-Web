import "package:flutter/material.dart";
import "package:web/web.dart" as web;
import "dart:js_interop";

class AppPreferences extends ChangeNotifier {
  ThemeMode _themeMode = ThemeMode.light;
  Locale _locale = const Locale("sv");

  ThemeMode get themeMode => _themeMode;
  Locale get locale => _locale;

  AppPreferences() {
    readInitialValues();
    addListeners();
  }

  void readInitialValues() {
    final storedTheme = web.window.localStorage.getItem("theme");
    if (storedTheme != null) {
      updateTheme(storedTheme);
    }

    final storedLocale = web.window.localStorage.getItem("language");
    if (storedLocale != null) {
      updateLocale(storedLocale);
    }
  }

  void addListeners() {
    web.window.addEventListener("themeChanged", ((web.Event event) {
      final customEvent = event as web.CustomEvent;
      final theme = (customEvent.detail as JSObject)
          .dartify() as Map;

      updateTheme(theme["theme"]);
    }).toJS);

    web.window.addEventListener("languageChanged", ((web.Event event) {
      final customEvent = event as web.CustomEvent;
      final locale = (customEvent.detail as JSObject)
          .dartify() as Map;

      updateLocale(locale["language"]);
    }).toJS);
  }

  void updateTheme(String theme) {
    final newTheme = theme == "dark" ? ThemeMode.dark : ThemeMode.light;
    if (_themeMode == newTheme) return;

    _themeMode = newTheme;
    notifyListeners();
  }

  void updateLocale(String language) {
    final newLocale = Locale(language);
    if (_locale == newLocale) return;

    _locale = newLocale;
    notifyListeners();
  }
}