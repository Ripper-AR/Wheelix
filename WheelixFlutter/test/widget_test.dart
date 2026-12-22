import 'package:flutter_test/flutter_test.dart';
import 'package:wheelix/main.dart';
import 'package:wheelix/state/app_state.dart';

void main() {
  testWidgets('Splash screen displays Wheelix branding and navigates to login',
      (WidgetTester tester) async {
    final state = AppState();
    await tester.pumpWidget(WheelixApp(state: state));
    expect(find.text('Wheelix'), findsOneWidget);
    expect(find.text('Drive care in one smooth experience'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 1300));
    await tester.pumpAndSettle();
    expect(find.text('Get Started'), findsOneWidget);

    await tester.tap(find.text('Get Started'));
    await tester.pumpAndSettle();
    expect(find.text('Welcome Back'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });
}
