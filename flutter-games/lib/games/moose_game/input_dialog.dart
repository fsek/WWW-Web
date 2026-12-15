import 'package:flutter/material.dart';

Future<String?> inputDialog(BuildContext context, String title, String fieldText, bool popTwice, {String startText = ""}) {
  // Pop twice is used for if dialog is opened as you change window,
  // so if poptwice = true you go back to actual previous window
  // might have more or less application but i think thats how it would be used.
  // basically go back two screens

  TextEditingController _textFieldController = TextEditingController(text: startText);

  return showDialog(
    context: context,
    builder: (context) {
      return AlertDialog(
        title: Text(
          title,
          style: TextStyle(
            fontSize: 25
          )
        ),
        content: TextField(
          keyboardType: TextInputType.text,
          controller: _textFieldController,
          decoration: InputDecoration(
            hintText: fieldText,
          ),
          onSubmitted: (_) => Navigator.pop(context, _textFieldController.text),
          style: TextStyle(
            fontSize: 20,
          )
        ),
        actions: [
          TextButton(
            child: Padding(
              padding: EdgeInsetsGeometry.all(5),
              child: Text(
                "Cancel",
                style: TextStyle(
                  fontSize: 20
                )
              )
            ),
            onPressed: () {
              if (popTwice) {
                NavigatorState nav = Navigator.of(context);
                nav.pop();
                nav.pop();
              } else {
                Navigator.pop(context);
              }
            },
          ),
          TextButton(
            child: Padding(
              padding: EdgeInsetsGeometry.all(5),
              child: Text(
                'Enter',
                style: TextStyle(
                  fontSize: 20
                )
              )
            ),
            onPressed: () {
              Navigator.pop(context, _textFieldController.text);
            },
          ),
        ],
      );
    },
  );
}
