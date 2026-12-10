import 'package:flutter_test/flutter_test.dart';

import 'package:wheelix_flutter/data/wheelix_repository.dart';
import 'package:wheelix_flutter/main.dart';

void main() {
  testWidgets(
    'release configuration without Supabase fails closed',
    (WidgetTester tester) async {
      await tester.pumpWidget(const WheelixApp());

      expect(find.text('Wheelix is getting ready'), findsOneWidget);
      expect(find.text('Quick Wash'), findsNothing);
    },
    skip: isSupabaseConfigured || isPreviewMode,
  );
}
