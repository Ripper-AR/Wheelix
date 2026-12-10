import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'data/wheelix_repository.dart';
import 'screens/wheelix_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (supabaseUrl.isNotEmpty != supabasePublishableKey.isNotEmpty) {
    throw StateError(
      'Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, or leave both empty.',
    );
  }
  if (isSupabaseConfigured) {
    await Supabase.initialize(
      url: supabaseUrl,
      publishableKey: supabasePublishableKey,
    );
  }
  runApp(const WheelixApp());
}

class WheelixApp extends StatelessWidget {
  const WheelixApp({super.key});

  @override
  Widget build(BuildContext context) {
    const seedColor = Color(0xFF246BFD);
    return MaterialApp(
      title: 'Wheelix',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: seedColor,
          primary: seedColor,
          surface: const Color(0xFFF7F8FA),
        ),
        scaffoldBackgroundColor: const Color(0xFFF7F8FA),
        fontFamily: 'Roboto',
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFFF7F8FA),
          surfaceTintColor: Colors.transparent,
          centerTitle: false,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide.none,
          ),
        ),
      ),
      home: !isSupabaseConfigured && !isPreviewMode
          ? const _LaunchUnavailableScreen()
          : WheelixShell(repository: WheelixRepository()),
    );
  }
}

class _LaunchUnavailableScreen extends StatelessWidget {
  const _LaunchUnavailableScreen();

  @override
  Widget build(BuildContext context) => const Scaffold(
    body: Center(
      child: Padding(
        padding: EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.car_repair_rounded, size: 56),
            SizedBox(height: 16),
            Text(
              'Wheelix is getting ready',
              style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
            ),
            SizedBox(height: 8),
            Text(
              'Bookings are not available right now. Please try again later.',
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    ),
  );
}
