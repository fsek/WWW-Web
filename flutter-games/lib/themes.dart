import 'package:flutter/material.dart';

final ThemeData themeFdark = ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: const Color.fromRGBO(235, 113, 37, 1), 
    brightness: Brightness.dark,
    primary: const Color.fromRGBO(235, 113, 37, 1), 

    onPrimary: Colors.white,
    onPrimaryContainer: Colors.black, 
    surface: Color.fromRGBO(50, 49, 45, 1),
    surfaceTint: Color.from(alpha: 1, red: 0.22, green: 0.114, blue: 0.012), 
  ),

  primaryColor: const Color.fromRGBO(235, 113, 37, 1), 
  primaryColorLight: Color.fromRGBO(186, 83, 19, 1), 

  appBarTheme: AppBarTheme(backgroundColor: Color.fromRGBO(235, 113, 37, 1)),
  textButtonTheme: TextButtonThemeData(
    style: ButtonStyle(
      backgroundColor: WidgetStateProperty.all<Color>(Colors.orange[700]!),
      foregroundColor: WidgetStateProperty.all<Color>(Colors.white),
      overlayColor: WidgetStateProperty.all<Color>(Colors.white.withAlpha(26)),
    )
  )
);

final ThemeData themeF = ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: const Color.fromRGBO(245, 124, 0, 1),
    brightness: Brightness.light,
    primary: Colors.orange[600],

    onPrimary: Colors.black, 
    onPrimaryContainer: Colors.white,
    surface: Color.fromRGBO(255, 254, 251, 1),
    surfaceTint: Colors.orange[100]
  ),

  primaryColor: const Color.fromRGBO(245, 124, 0, 1),
  primaryColorLight: const Color.fromRGBO(251, 140, 0, 1),

  appBarTheme: AppBarTheme(backgroundColor: Colors.orange[700]),
  textButtonTheme: TextButtonThemeData(
    style: ButtonStyle(
      backgroundColor: WidgetStateProperty.all<Color>(Colors.orange[700]!),
      foregroundColor: WidgetStateProperty.all<Color>(Colors.white),
      overlayColor: WidgetStateProperty.all<Color>(Colors.white.withAlpha(26)),
    )
  )
);
