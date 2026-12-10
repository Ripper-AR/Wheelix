import 'dart:async';

import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data/wheelix_repository.dart';
import '../models/wheelix_service.dart';
import 'auth_screen.dart';

const _categories = [
  'All',
  'Cleaning',
  'Tires',
  'Glass',
  'Painting',
  'Electrical',
];

class WheelixShell extends StatefulWidget {
  const WheelixShell({required this.repository, super.key});

  final WheelixRepository repository;

  @override
  State<WheelixShell> createState() => _WheelixShellState();
}

class _WheelixShellState extends State<WheelixShell> {
  int _selectedTab = 0;
  int _bookingRefreshToken = 0;
  final Set<String> _favorites = {};
  StreamSubscription<AuthState>? _authSubscription;

  @override
  void initState() {
    super.initState();
    if (isSupabaseConfigured) {
      _authSubscription = widget.repository.authChanges.listen(
        (_) => _refreshFavorites(),
      );
      _refreshFavorites();
    }
  }

  @override
  void dispose() {
    unawaited(_authSubscription?.cancel());
    super.dispose();
  }

  Future<void> _refreshFavorites() async {
    try {
      final serviceIds = await widget.repository.loadFavoriteServiceIds();
      if (!mounted) return;
      setState(() {
        _favorites
          ..clear()
          ..addAll(serviceIds);
      });
    } catch (error) {
      if (mounted) _showMessage('Could not load favorites: $error');
    }
  }

  Future<void> _toggleFavorite(WheelixService service) async {
    final key = service.id ?? service.name;
    final shouldSave = !_favorites.contains(key);
    setState(() {
      if (shouldSave) {
        _favorites.add(key);
      } else {
        _favorites.remove(key);
      }
    });

    if (service.id == null || widget.repository.currentUser == null) return;
    try {
      await widget.repository.setFavorite(service.id!, isFavorite: shouldSave);
    } catch (error) {
      if (!mounted) return;
      setState(() {
        if (shouldSave) {
          _favorites.remove(key);
        } else {
          _favorites.add(key);
        }
      });
      _showMessage('Could not update favorite: $error');
    }
  }

  Future<void> _openBooking(WheelixService service) async {
    if (isSupabaseConfigured && widget.repository.currentUser == null) {
      await Navigator.of(
        context,
      ).push(MaterialPageRoute<void>(builder: (_) => const AuthScreen()));
      if (!mounted || widget.repository.currentUser == null) return;
    }

    if (isSupabaseConfigured) {
      try {
        final role = await widget.repository.loadCurrentRole();
        if (!mounted) return;
        if (role != 'customer') {
          _showMessage('Only customer accounts can book a service.');
          return;
        }
      } catch (error) {
        if (mounted) _showMessage('Could not verify your account role: $error');
        return;
      }
    }
    if (!mounted) return;
    final didBook = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (_) =>
            BookingScreen(repository: widget.repository, service: service),
      ),
    );
    if (didBook == true && mounted) {
      setState(() => _bookingRefreshToken++);
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    if (isSupabaseConfigured) {
      return StreamBuilder<AuthState>(
        stream: widget.repository.authChanges,
        builder: (context, snapshot) => _buildShell(),
      );
    }
    return _buildShell();
  }

  Widget _buildShell() {
    final pages = [
      _HomeTab(
        repository: widget.repository,
        favorites: _favorites,
        onFavorite: _toggleFavorite,
        onOpenBooking: _openBooking,
      ),
      _NearbyTab(repository: widget.repository, onOpenBooking: _openBooking),
      _BookingsTab(
        repository: widget.repository,
        refreshToken: _bookingRefreshToken,
      ),
      _ProfileTab(repository: widget.repository),
    ];

    return Scaffold(
      body: IndexedStack(index: _selectedTab, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedTab,
        onDestinationSelected: (index) {
          setState(() => _selectedTab = index);
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.location_on_outlined),
            selectedIcon: Icon(Icons.location_on_rounded),
            label: 'Nearby',
          ),
          NavigationDestination(
            icon: Icon(Icons.calendar_month_outlined),
            selectedIcon: Icon(Icons.calendar_month_rounded),
            label: 'Bookings',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}

class _HomeTab extends StatefulWidget {
  const _HomeTab({
    required this.repository,
    required this.favorites,
    required this.onFavorite,
    required this.onOpenBooking,
  });

  final WheelixRepository repository;
  final Set<String> favorites;
  final ValueChanged<WheelixService> onFavorite;
  final ValueChanged<WheelixService> onOpenBooking;

  @override
  State<_HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<_HomeTab> {
  late Future<List<WheelixService>> _servicesFuture;
  String _category = 'All';
  String _search = '';

  @override
  void initState() {
    super.initState();
    _servicesFuture = widget.repository.loadServices();
  }

  void _reload() {
    setState(() => _servicesFuture = widget.repository.loadServices());
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SafeArea(
      child: FutureBuilder<List<WheelixService>>(
        future: _servicesFuture,
        builder: (context, snapshot) {
          final services = snapshot.data ?? const <WheelixService>[];
          final filtered = services.where((service) {
            final matchesCategory =
                _category == 'All' || service.category == _category;
            final query = _search.trim().toLowerCase();
            final matchesSearch =
                query.isEmpty ||
                service.name.toLowerCase().contains(query) ||
                service.provider.toLowerCase().contains(query) ||
                service.category.toLowerCase().contains(query);
            return matchesCategory && matchesSearch;
          }).toList();

          if (snapshot.hasError) {
            return _ErrorPanel(
              message: 'Could not load services: ${snapshot.error}',
              onRetry: _reload,
            );
          }

          return RefreshIndicator(
            onRefresh: () async => _reload(),
            child: CustomScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                  sliver: SliverToBoxAdapter(
                    child: Row(
                      children: [
                        Container(
                          width: 46,
                          height: 46,
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary,
                            borderRadius: BorderRadius.circular(15),
                          ),
                          child: const Icon(
                            Icons.directions_car_filled_rounded,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Wheelix',
                                style: theme.textTheme.titleLarge?.copyWith(
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.5,
                                ),
                              ),
                              Text(
                                'Your car, taken care of',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: Colors.black54,
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton.filledTonal(
                          tooltip: 'Refresh services',
                          onPressed: _reload,
                          icon: const Icon(Icons.refresh_rounded),
                        ),
                      ],
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 22, 20, 0),
                  sliver: SliverToBoxAdapter(
                    child: Container(
                      padding: const EdgeInsets.all(22),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF246BFD), Color(0xFF1248C7)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(24),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Car care,\nmade simple.',
                                  style: theme.textTheme.headlineSmall
                                      ?.copyWith(
                                        color: Colors.white,
                                        height: 1.15,
                                        fontWeight: FontWeight.w800,
                                      ),
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  'Find trusted services and book a time that works for you.',
                                  style: theme.textTheme.bodyMedium?.copyWith(
                                    color: Colors.white.withValues(alpha: 0.88),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Icon(
                            Icons.car_repair_rounded,
                            size: 64,
                            color: Colors.white,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 22, 20, 0),
                  sliver: SliverToBoxAdapter(
                    child: TextField(
                      onChanged: (value) => setState(() => _search = value),
                      decoration: const InputDecoration(
                        hintText: 'Search services or shops',
                        prefixIcon: Icon(Icons.search_rounded),
                      ),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.only(top: 18),
                  sliver: SliverToBoxAdapter(
                    child: SizedBox(
                      height: 42,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        scrollDirection: Axis.horizontal,
                        itemCount: _categories.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 8),
                        itemBuilder: (context, index) {
                          final category = _categories[index];
                          return ChoiceChip(
                            label: Text(category),
                            selected: _category == category,
                            onSelected: (_) =>
                                setState(() => _category = category),
                          );
                        },
                      ),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 22, 20, 12),
                  sliver: SliverToBoxAdapter(
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            _category == 'All' ? 'Popular services' : _category,
                            style: theme.textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        if (isPreviewMode)
                          const Text(
                            'Preview',
                            style: TextStyle(
                              color: Colors.black54,
                              fontSize: 12,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                if (snapshot.connectionState == ConnectionState.waiting)
                  const SliverFillRemaining(
                    hasScrollBody: false,
                    child: Center(child: CircularProgressIndicator()),
                  )
                else if (filtered.isEmpty)
                  SliverFillRemaining(
                    hasScrollBody: false,
                    child: Center(
                      child: Padding(
                        padding: const EdgeInsets.all(28),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.storefront_outlined,
                              size: 40,
                              color: Colors.black45,
                            ),
                            const SizedBox(height: 12),
                            Text(
                              services.isEmpty
                                  ? 'No approved services yet'
                                  : 'No matching services found.',
                              textAlign: TextAlign.center,
                              style: theme.textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              services.isEmpty
                                  ? 'Wheelix is onboarding service providers. Please check back soon.'
                                  : 'Try another category or search term.',
                              textAlign: TextAlign.center,
                              style: theme.textTheme.bodyMedium?.copyWith(
                                color: Colors.black54,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  )
                else
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                    sliver: SliverList.separated(
                      itemCount: filtered.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 14),
                      itemBuilder: (context, index) {
                        final service = filtered[index];
                        final key = service.id ?? service.name;
                        return _ServiceCard(
                          service: service,
                          isFavorite: widget.favorites.contains(key),
                          onFavorite: () => widget.onFavorite(service),
                          onBook: () => widget.onOpenBooking(service),
                        );
                      },
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _ServiceCard extends StatelessWidget {
  const _ServiceCard({
    required this.service,
    required this.isFavorite,
    required this.onFavorite,
    required this.onBook,
  });

  final WheelixService service;
  final bool isFavorite;
  final VoidCallback onFavorite;
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      margin: EdgeInsets.zero,
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: Colors.black.withValues(alpha: 0.06)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) =>
                _ServiceDetailsScreen(service: service, onBook: onBook),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              height: 170,
              width: double.infinity,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset(
                    service.imageAsset,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => ColoredBox(
                      color: theme.colorScheme.primaryContainer,
                      child: const Icon(Icons.car_repair_rounded, size: 52),
                    ),
                  ),
                  Positioned(
                    top: 12,
                    left: 12,
                    child: _Pill(
                      label: service.category,
                      background: Colors.white.withValues(alpha: 0.94),
                    ),
                  ),
                  if (service.discount != null)
                    Positioned(
                      top: 12,
                      right: 12,
                      child: _Pill(
                        label: service.discount!,
                        background: const Color(0xFFE7F8EF),
                        foreground: const Color(0xFF147A45),
                      ),
                    ),
                  Positioned(
                    bottom: 12,
                    right: 12,
                    child: Material(
                      color: Colors.white,
                      shape: const CircleBorder(),
                      child: IconButton(
                        tooltip: isFavorite
                            ? 'Remove from favorites'
                            : 'Add to favorites',
                        onPressed: onFavorite,
                        icon: Icon(
                          isFavorite
                              ? Icons.favorite_rounded
                              : Icons.favorite_border_rounded,
                          color: isFavorite ? Colors.red : Colors.black87,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          service.name,
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      if (service.rating != null) ...[
                        const Icon(
                          Icons.star_rounded,
                          color: Color(0xFFFFB31A),
                          size: 18,
                        ),
                        const SizedBox(width: 3),
                        Text(service.rating!.toStringAsFixed(1)),
                      ],
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    '${service.provider}  ·  ${service.location}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: Colors.black54,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Text(
                        '${service.currency} ${service.price.toStringAsFixed(0)}',
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: theme.colorScheme.primary,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Text(
                        '${service.durationMinutes} min',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: Colors.black54,
                        ),
                      ),
                      const Spacer(),
                      FilledButton.tonal(
                        onPressed: onBook,
                        child: const Text('Book'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.label, required this.background, this.foreground});

  final String label;
  final Color background;
  final Color? foreground;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: background,
      borderRadius: BorderRadius.circular(30),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: foreground ?? Colors.black87,
        fontSize: 12,
        fontWeight: FontWeight.w700,
      ),
    ),
  );
}

class _ServiceDetailsScreen extends StatelessWidget {
  const _ServiceDetailsScreen({required this.service, required this.onBook});

  final WheelixService service;
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(service.category)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: Image.asset(
              service.imageAsset,
              height: 240,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => Container(
                height: 240,
                color: theme.colorScheme.primaryContainer,
                child: const Icon(Icons.car_repair_rounded, size: 64),
              ),
            ),
          ),
          const SizedBox(height: 20),
          Text(
            service.name,
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '${service.provider} · ${service.location}',
            style: theme.textTheme.bodyLarge?.copyWith(color: Colors.black54),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              _InfoTile(
                icon: Icons.payments_outlined,
                label:
                    '${service.currency} ${service.price.toStringAsFixed(0)}',
              ),
              const SizedBox(width: 10),
              _InfoTile(
                icon: Icons.schedule_rounded,
                label: '${service.durationMinutes} minutes',
              ),
              if (service.rating != null) ...[
                const SizedBox(width: 10),
                _InfoTile(
                  icon: Icons.star_rounded,
                  label: service.rating!.toStringAsFixed(1),
                ),
              ],
            ],
          ),
          const SizedBox(height: 24),
          Text(
            'About this service',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          Text(service.description),
          const SizedBox(height: 28),
          FilledButton(
            onPressed: onBook,
            child: const Padding(
              padding: EdgeInsets.symmetric(vertical: 14),
              child: Text('Choose a time'),
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        children: [
          Icon(icon, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 6),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    ),
  );
}

class _NearbyTab extends StatefulWidget {
  const _NearbyTab({required this.repository, required this.onOpenBooking});

  final WheelixRepository repository;
  final ValueChanged<WheelixService> onOpenBooking;

  @override
  State<_NearbyTab> createState() => _NearbyTabState();
}

class _NearbyTabState extends State<_NearbyTab> {
  late Future<List<WheelixService>> _services;

  @override
  void initState() {
    super.initState();
    _services = widget.repository.loadServices();
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: FutureBuilder<List<WheelixService>>(
        future: _services,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return _ErrorPanel(
              message: 'Could not load nearby shops: ${snapshot.error}',
              onRetry: () =>
                  setState(() => _services = widget.repository.loadServices()),
            );
          }
          final services = snapshot.data ?? const <WheelixService>[];
          return CustomScrollView(
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 14),
                sliver: SliverToBoxAdapter(
                  child: Text(
                    'Nearby services',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                sliver: SliverToBoxAdapter(
                  child: Container(
                    height: 210,
                    decoration: BoxDecoration(
                      color: const Color(0xFFE4ECFC),
                      borderRadius: BorderRadius.circular(24),
                    ),
                    child: const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.map_outlined, size: 54),
                        SizedBox(height: 10),
                        Text(
                          'Explore trusted car care near you',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Location-based maps can be enabled in a future update.',
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
                sliver: SliverToBoxAdapter(
                  child: Text(
                    'Available shops',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              if (snapshot.connectionState == ConnectionState.waiting)
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (services.isEmpty)
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(child: Text('No services available yet.')),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                  sliver: SliverList.separated(
                    itemCount: services.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final service = services[index];
                      return ListTile(
                        tileColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(18),
                        ),
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(
                            context,
                          ).colorScheme.primaryContainer,
                          child: const Icon(Icons.storefront_outlined),
                        ),
                        title: Text(service.provider),
                        subtitle: Text(
                          '${service.location} · ${service.category}',
                        ),
                        trailing: const Icon(Icons.chevron_right_rounded),
                        onTap: () => widget.onOpenBooking(service),
                      );
                    },
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class BookingScreen extends StatefulWidget {
  const BookingScreen({
    required this.repository,
    required this.service,
    super.key,
  });

  final WheelixRepository repository;
  final WheelixService service;

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  late DateTime _date;
  String _slot = '09:00';
  late String _idempotencyKey;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _date = DateTime.now().add(const Duration(days: 1));
    _idempotencyKey = widget.repository.newIdempotencyKey();
  }

  Future<void> _chooseDate() async {
    final now = DateTime.now();
    final selected = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: DateTime(now.year + 1, now.month, now.day),
    );
    if (selected != null) {
      setState(() {
        _date = selected;
        final available = _availableSlots;
        if (!available.contains(_slot)) {
          _slot = available.isEmpty ? '' : available.first;
        }
        _idempotencyKey = widget.repository.newIdempotencyKey();
      });
    }
  }

  void _selectSlot(String slot) {
    setState(() {
      _slot = slot;
      _idempotencyKey = widget.repository.newIdempotencyKey();
    });
  }

  List<String> get _availableSlots {
    const slots = ['09:00', '11:00', '13:00', '15:00', '17:00'];
    final now = DateTime.now();
    return slots.where((slot) {
      final parts = slot.split(':');
      final start = DateTime(
        _date.year,
        _date.month,
        _date.day,
        int.parse(parts[0]),
        int.parse(parts[1]),
      );
      return start.isAfter(now);
    }).toList();
  }

  DateTime get _startTime {
    final parts = _slot.split(':');
    return DateTime(
      _date.year,
      _date.month,
      _date.day,
      int.parse(parts[0]),
      int.parse(parts[1]),
    );
  }

  Future<void> _createBooking() async {
    if (!_availableSlots.contains(_slot)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Choose a future available time.')),
      );
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      final bookingId = await widget.repository.createBooking(
        service: widget.service,
        startTime: _startTime,
        paymentMethod: 'cash',
        idempotencyKey: _idempotencyKey,
      );
      if (!mounted) return;
      final isPreview = isPreviewMode;
      await showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          icon: const Icon(Icons.check_circle_outline_rounded, size: 44),
          title: Text(
            isPreview ? 'Preview booking created' : 'Booking request sent',
          ),
          content: Text(
            isPreview
                ? 'This sample booking is only stored for this app session; it was not sent to a shop.\nPreview ID: $bookingId'
                : 'Your request is pending shop confirmation.\nBooking ID: $bookingId',
          ),
          actions: [
            FilledButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Done'),
            ),
          ],
        ),
      );
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Booking failed: $error')));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final service = widget.service;
    return Scaffold(
      appBar: AppBar(title: const Text('Choose a time')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            service.name,
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 6),
          Text('${service.provider} · ${service.location}'),
          const SizedBox(height: 22),
          Text(
            'Select date',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: _chooseDate,
            icon: const Icon(Icons.calendar_month_outlined),
            label: Text(
              '${_date.day}/${_date.month}/${_date.year}',
              style: const TextStyle(fontSize: 16),
            ),
          ),
          const SizedBox(height: 22),
          Text(
            'Available times',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 10),
          if (_availableSlots.isEmpty)
            const Text('No future times remain for this date. Choose another.')
          else
            Wrap(
              spacing: 9,
              runSpacing: 9,
              children: _availableSlots
                  .map(
                    (slot) => ChoiceChip(
                      label: Text(slot),
                      selected: _slot == slot,
                      onSelected: (_) => _selectSlot(slot),
                    ),
                  )
                  .toList(),
            ),
          const SizedBox(height: 22),
          Text(
            'Payment',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
            ),
            child: const Row(
              children: [
                Icon(Icons.payments_outlined),
                SizedBox(width: 12),
                Expanded(child: Text('Cash on arrival')),
              ],
            ),
          ),
          const SizedBox(height: 24),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Row(
              children: [
                const Icon(Icons.receipt_long_outlined),
                const SizedBox(width: 12),
                const Expanded(child: Text('Estimated service price')),
                Text(
                  '${service.currency} ${service.price.toStringAsFixed(0)}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _isSubmitting || _availableSlots.isEmpty
                ? null
                : _createBooking,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: _isSubmitting
                  ? const SizedBox.square(
                      dimension: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Request booking'),
            ),
          ),
        ],
      ),
    );
  }
}

class _BookingsTab extends StatefulWidget {
  const _BookingsTab({required this.repository, required this.refreshToken});

  final WheelixRepository repository;
  final int refreshToken;

  @override
  State<_BookingsTab> createState() => _BookingsTabState();
}

class _BookingsTabState extends State<_BookingsTab> {
  Future<List<Map<String, dynamic>>>? _bookings;

  @override
  void didUpdateWidget(covariant _BookingsTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.refreshToken != oldWidget.refreshToken) _reload();
  }

  void _reload() {
    setState(() {
      _bookings = widget.repository.loadBookings();
    });
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.repository.currentUser;
    return SafeArea(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 12),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'My bookings',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                IconButton(
                  tooltip: 'Refresh bookings',
                  onPressed: user == null ? null : _reload,
                  icon: const Icon(Icons.refresh_rounded),
                ),
              ],
            ),
          ),
          Expanded(
            child: isPreviewMode
                ? FutureBuilder<List<Map<String, dynamic>>>(
                    future: _bookings ??= widget.repository.loadBookings(),
                    builder: (context, snapshot) {
                      if (snapshot.hasError) {
                        return _ErrorPanel(
                          message:
                              'Could not load preview bookings: ${snapshot.error}',
                          onRetry: _reload,
                        );
                      }
                      if (snapshot.connectionState == ConnectionState.waiting) {
                        return const Center(child: CircularProgressIndicator());
                      }
                      final bookings = snapshot.data ?? [];
                      if (bookings.isEmpty) {
                        return const _NoticePanel(
                          icon: Icons.calendar_month_outlined,
                          title: 'No bookings yet',
                          message:
                              'Try a sample booking. Preview requests stay in this session and are not sent to a shop.',
                        );
                      }
                      return _BookingList(
                        bookings: bookings,
                        onRefresh: _reload,
                        isPreview: true,
                      );
                    },
                  )
                : user == null
                ? _NoticePanel(
                    icon: Icons.lock_outline,
                    title: 'Sign in to continue',
                    message: 'Your bookings are private to your account.',
                    actionLabel: 'Sign in',
                    onAction: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const AuthScreen(),
                      ),
                    ),
                  )
                : FutureBuilder<List<Map<String, dynamic>>>(
                    future: _bookings ??= widget.repository.loadBookings(),
                    builder: (context, snapshot) {
                      if (snapshot.hasError) {
                        return _ErrorPanel(
                          message: 'Could not load bookings: ${snapshot.error}',
                          onRetry: _reload,
                        );
                      }
                      if (snapshot.connectionState == ConnectionState.waiting) {
                        return const Center(child: CircularProgressIndicator());
                      }
                      final bookings = snapshot.data ?? [];
                      if (bookings.isEmpty) {
                        return const _NoticePanel(
                          icon: Icons.calendar_month_outlined,
                          title: 'No bookings yet',
                          message: 'Your service requests will appear here.',
                        );
                      }
                      return _BookingList(
                        bookings: bookings,
                        onRefresh: _reload,
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class _BookingList extends StatelessWidget {
  const _BookingList({
    required this.bookings,
    required this.onRefresh,
    this.isPreview = false,
  });

  final List<Map<String, dynamic>> bookings;
  final VoidCallback onRefresh;
  final bool isPreview;

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: () async => onRefresh(),
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        itemCount: bookings.length,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final booking = bookings[index];
          final service = _relatedRecord(booking['services']);
          final shop = _relatedRecord(booking['shops']);
          final start = DateTime.tryParse(
            booking['start_time'] as String? ?? '',
          );
          final status = booking['status'] as String? ?? 'pending';
          final price = booking['price_at_booking']?.toString() ?? '-';
          final currency = (booking['currency'] as String? ?? 'EGP').trim();
          return Card(
            color: Colors.white,
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          service['name'] as String? ?? 'Car service',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 16,
                          ),
                        ),
                      ),
                      _Pill(
                        label: isPreview
                            ? 'Preview only'
                            : status.replaceAll('_', ' '),
                        background: isPreview
                            ? const Color(0xFFE8EAF0)
                            : status == 'confirmed'
                            ? const Color(0xFFE7F8EF)
                            : const Color(0xFFFFF2D8),
                      ),
                    ],
                  ),
                  const SizedBox(height: 7),
                  Text(shop['business_name'] as String? ?? 'Wheelix shop'),
                  const SizedBox(height: 8),
                  Text(
                    start == null
                        ? 'Time unavailable'
                        : '${start.day}/${start.month}/${start.year} at ${start.hour.toString().padLeft(2, '0')}:${start.minute.toString().padLeft(2, '0')}',
                    style: const TextStyle(color: Colors.black54),
                  ),
                  const SizedBox(height: 8),
                  Text('$currency $price'),
                  if (isPreview) ...[
                    const SizedBox(height: 8),
                    const Text(
                      'Not sent to a shop. Connect Supabase for live bookings.',
                      style: TextStyle(color: Colors.black54, fontSize: 12),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _ProfileTab extends StatefulWidget {
  const _ProfileTab({required this.repository});

  final WheelixRepository repository;

  @override
  State<_ProfileTab> createState() => _ProfileTabState();
}

class _ProfileTabState extends State<_ProfileTab> {
  Future<String?>? _role;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final user = widget.repository.currentUser;
    final messenger = ScaffoldMessenger.of(context);
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Profile',
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 22),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(22),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: theme.colorScheme.primaryContainer,
                  child: Icon(
                    Icons.person_rounded,
                    color: theme.colorScheme.primary,
                    size: 30,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.email ?? 'Welcome to Wheelix',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 4),
                      if (user != null && isSupabaseConfigured)
                        FutureBuilder<String?>(
                          future: _role ??= widget.repository.loadCurrentRole(),
                          builder: (context, snapshot) => Text(
                            snapshot.hasError
                                ? 'Unable to load role: ${snapshot.error}'
                                : snapshot.data == null
                                ? 'Loading account role…'
                                : 'Account type: ${snapshot.data}',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: Colors.black54,
                            ),
                          ),
                        )
                      else
                        Text(
                          user == null
                              ? 'Find trusted car services'
                              : 'Signed in',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: Colors.black54,
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          if (isPreviewMode)
            const _NoticePanel(
              icon: Icons.settings_outlined,
              title: 'Preview mode',
              message:
                  'Add your Supabase URL and publishable key to enable accounts and bookings.',
            )
          else if (user == null)
            FilledButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const AuthScreen()),
              ),
              icon: const Icon(Icons.login_rounded),
              label: const Text('Sign in or create account'),
            )
          else
            OutlinedButton.icon(
              onPressed: () async {
                try {
                  await widget.repository.signOut();
                  if (mounted) setState(() => _role = null);
                } catch (error) {
                  if (!mounted) return;
                  messenger.showSnackBar(
                    SnackBar(content: Text('Sign out failed: $error')),
                  );
                }
              },
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Sign out'),
            ),
          const SizedBox(height: 18),
          Text(
            'Tap the heart on a service to save it. Signed-in favorites sync with your account. Shop and admin management remains in the existing web and Expo clients.',
            style: theme.textTheme.bodySmall?.copyWith(color: Colors.black54),
          ),
        ],
      ),
    );
  }
}

class _NoticePanel extends StatelessWidget {
  const _NoticePanel({
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 50, color: theme.colorScheme.primary),
            const SizedBox(height: 12),
            Text(
              title,
              textAlign: TextAlign.center,
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 18),
              FilledButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

class _ErrorPanel extends StatelessWidget {
  const _ErrorPanel({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.error_outline_rounded, size: 44),
          const SizedBox(height: 12),
          Text(message, textAlign: TextAlign.center),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Try again'),
          ),
        ],
      ),
    ),
  );
}

Map<String, dynamic> _relatedRecord(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is List && value.isNotEmpty && value.first is Map) {
    return Map<String, dynamic>.from(value.first as Map);
  }
  return const {};
}
