import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_sv.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('sv'),
  ];

  /// No description provided for @encloseDay.
  ///
  /// In sv, this message translates to:
  /// **'Dag'**
  String get encloseDay;

  /// No description provided for @encloseBonus.
  ///
  /// In sv, this message translates to:
  /// **'Bonus'**
  String get encloseBonus;

  /// No description provided for @encloseWalls.
  ///
  /// In sv, this message translates to:
  /// **'Murar'**
  String get encloseWalls;

  /// No description provided for @encloseSubmit.
  ///
  /// In sv, this message translates to:
  /// **'Skicka in'**
  String get encloseSubmit;

  /// No description provided for @encloseScore.
  ///
  /// In sv, this message translates to:
  /// **'Poäng'**
  String get encloseScore;

  /// No description provided for @encloseOptimal.
  ///
  /// In sv, this message translates to:
  /// **'Optimal'**
  String get encloseOptimal;

  /// No description provided for @encloseYourSolution.
  ///
  /// In sv, this message translates to:
  /// **'Din lösning'**
  String get encloseYourSolution;

  /// No description provided for @encloseYourBest.
  ///
  /// In sv, this message translates to:
  /// **'Ditt bästa'**
  String get encloseYourBest;

  /// No description provided for @encloseIfEnclosed.
  ///
  /// In sv, this message translates to:
  /// **'om i hagen'**
  String get encloseIfEnclosed;

  /// No description provided for @enclosePreviousDays.
  ///
  /// In sv, this message translates to:
  /// **'Tidigare dagar'**
  String get enclosePreviousDays;

  /// No description provided for @encloseBonusLevels.
  ///
  /// In sv, this message translates to:
  /// **'Bonusnivåer'**
  String get encloseBonusLevels;

  /// No description provided for @encloseHowToPlay.
  ///
  /// In sv, this message translates to:
  /// **'Hur man spelar'**
  String get encloseHowToPlay;

  /// No description provided for @encloseInstruction.
  ///
  /// In sv, this message translates to:
  /// **'Målet är att bygga en så stor hage som möjligt åt älgen genom att placera murar (klicka) i rutnätet. Älgen kan inte röra sig över vatten eller diagonalt. Ju mer gräs i din hage, desto högre din poäng. Du har ett begränsat antal murar så använd dem vist'**
  String get encloseInstruction;

  /// No description provided for @enclosePerfect.
  ///
  /// In sv, this message translates to:
  /// **'PERFEKT!!!'**
  String get enclosePerfect;

  /// No description provided for @enclosePrettyGood.
  ///
  /// In sv, this message translates to:
  /// **'Ganska bra!'**
  String get enclosePrettyGood;

  /// No description provided for @encloseNotBad.
  ///
  /// In sv, this message translates to:
  /// **'Inte illa!'**
  String get encloseNotBad;

  /// No description provided for @encloseNotTheWorst.
  ///
  /// In sv, this message translates to:
  /// **'Jag har sett värre!'**
  String get encloseNotTheWorst;

  /// No description provided for @encloseComeOn.
  ///
  /// In sv, this message translates to:
  /// **'Kom igen...'**
  String get encloseComeOn;

  /// No description provided for @encloseBetterThan.
  ///
  /// In sv, this message translates to:
  /// **'Du fick lika bra eller bättre än'**
  String get encloseBetterThan;

  /// No description provided for @enclosePercentOfPlayers.
  ///
  /// In sv, this message translates to:
  /// **'% av spelare'**
  String get enclosePercentOfPlayers;

  /// No description provided for @encloseYourScore.
  ///
  /// In sv, this message translates to:
  /// **'Din poäng'**
  String get encloseYourScore;

  /// No description provided for @encloseSubmitErrorTitle.
  ///
  /// In sv, this message translates to:
  /// **'Ett problem uppstod med att skicka in ditt svar'**
  String get encloseSubmitErrorTitle;

  /// No description provided for @encloseSubmitErrorText.
  ///
  /// In sv, this message translates to:
  /// **'Försök igen senare\n\nAnledningen var'**
  String get encloseSubmitErrorText;

  /// No description provided for @encloseOptimalScore.
  ///
  /// In sv, this message translates to:
  /// **'Optimal poäng'**
  String get encloseOptimalScore;

  /// No description provided for @encloseOccurrences.
  ///
  /// In sv, this message translates to:
  /// **'Förekomster'**
  String get encloseOccurrences;

  /// No description provided for @encloseOccurrence.
  ///
  /// In sv, this message translates to:
  /// **'Förekomst'**
  String get encloseOccurrence;

  /// No description provided for @encloseNoLevels.
  ///
  /// In sv, this message translates to:
  /// **'Inga banor än. Kolla igen senare.\n\nFram till dess strövar jag fritt!!! (:'**
  String get encloseNoLevels;

  /// No description provided for @encloseErrorLevels.
  ///
  /// In sv, this message translates to:
  /// **'Något gick fel med att hämta banorna. Försök igen senare.\n\nExisterar jag ens utanför dessa banor? );'**
  String get encloseErrorLevels;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'sv'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'sv':
      return AppLocalizationsSv();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
