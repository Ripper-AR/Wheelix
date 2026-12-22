import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'screens/splash_screen.dart';
import 'services/supabase_config.dart';
import 'state/app_state.dart';
import 'theme/wheelix_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (isSupabaseConfigured) {
    await Supabase.initialize(
      url: supabaseUrl,
      publishableKey: supabasePublishableKey,
    );
  }
  final appState = AppState();
  runApp(WheelixApp(state: appState));
}

class WheelixApp extends StatelessWidget {
  const WheelixApp({super.key, required this.state});

  final AppState state;

  @override
  Widget build(BuildContext context) {
    return WheelixScope(
      state: state,
      child: MaterialApp(
        title: 'Wheelix',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: ColorScheme.fromSeed(
            seedColor: WheelixColors.accent,
            primary: WheelixColors.accent,
          ),
          scaffoldBackgroundColor: WheelixColors.darkBg1,
        ),
        home: const SplashScreen(),
      ),
    );
  }
}
