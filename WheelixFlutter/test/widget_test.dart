// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

import 'package:flutter_test/flutter_test.dart';

import 'package:wheelix_flutter/main.dart';

void main() {
  testWidgets('shows Wheelix service discovery in preview mode', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const WheelixApp());
    await tester.pumpAndSettle();

    expect(find.text('Cash on arrival'), findsNothing);
    expect(find.text('Wheelix'), findsOneWidget);
    expect(find.text('Popular services'), findsOneWidget);
    expect(find.text('Quick Wash'), findsOneWidget);

    final addFavoriteButton = find.byTooltip('Add to favorites').first;
    await tester.ensureVisible(addFavoriteButton);
    await tester.pumpAndSettle();
    await tester.tap(addFavoriteButton);
    await tester.pumpAndSettle();
    expect(find.byTooltip('Remove from favorites'), findsOneWidget);

    final bookButton = find.text('Book').first;
    await tester.ensureVisible(bookButton);
    await tester.pumpAndSettle();
    await tester.tap(bookButton);
    await tester.pumpAndSettle();

    expect(find.text('Cash on arrival'), findsOneWidget);
    expect(find.text('Card'), findsNothing);
    expect(find.text('Card number'), findsNothing);

    await tester.tap(find.text('Choose a time'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Request booking'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Preview booking created'), findsOneWidget);

    await tester.tap(find.text('Done'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Bookings').last);
    await tester.pumpAndSettle();
    expect(find.text('Preview only'), findsOneWidget);
    expect(find.text('Quick Wash'), findsOneWidget);
  });
}
