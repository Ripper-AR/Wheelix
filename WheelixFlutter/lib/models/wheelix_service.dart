class WheelixService {
  const WheelixService({
    required this.name,
    required this.category,
    required this.description,
    required this.provider,
    required this.location,
    required this.price,
    required this.currency,
    required this.durationMinutes,
    required this.imageAsset,
    this.id,
    this.shopId,
    this.branchId,
    this.rating,
    this.discount,
  });

  final String? id;
  final String? shopId;
  final String? branchId;
  final String name;
  final String category;
  final String description;
  final String provider;
  final String location;
  final double price;
  final String currency;
  final int durationMinutes;
  final String imageAsset;
  final double? rating;
  final String? discount;

  static const demoServices = <WheelixService>[
    WheelixService(
      name: 'Quick Wash',
      category: 'Cleaning',
      description: 'A careful exterior wash to get your car looking fresh.',
      provider: 'Pak De Station',
      location: 'Nasr City, Cairo',
      price: 150,
      currency: 'EGP',
      durationMinutes: 30,
      imageAsset: 'assets/images/1.jpg',
      rating: 4.9,
      discount: 'Popular',
    ),
    WheelixService(
      name: 'Exterior Deep Clean',
      category: 'Cleaning',
      description: 'Detailed exterior cleaning with a hand-finished shine.',
      provider: 'Auto Shine Pro',
      location: 'Heliopolis, Cairo',
      price: 250,
      currency: 'EGP',
      durationMinutes: 60,
      imageAsset: 'assets/images/2.jpg',
      rating: 4.8,
      discount: '15% OFF',
    ),
    WheelixService(
      name: 'Tire Fitting',
      category: 'Tires',
      description: 'Professional tire fitting and wheel safety check.',
      provider: 'Speed Tires',
      location: 'Nasr City, Cairo',
      price: 200,
      currency: 'EGP',
      durationMinutes: 40,
      imageAsset: 'assets/images/3.jpg',
      rating: 4.8,
    ),
    WheelixService(
      name: 'Wheel Balancing',
      category: 'Tires',
      description: 'Balance your wheels for a smoother, steadier drive.',
      provider: 'Prime Tire Center',
      location: 'Zamalek, Cairo',
      price: 150,
      currency: 'EGP',
      durationMinutes: 30,
      imageAsset: 'assets/images/4.jpg',
      rating: 4.7,
    ),
    WheelixService(
      name: 'Windscreen Repair',
      category: 'Glass Repair',
      description: 'Repair small chips and cracks before they spread.',
      provider: 'ClearView Glass',
      location: 'Dokki, Giza',
      price: 450,
      currency: 'EGP',
      durationMinutes: 60,
      imageAsset: 'assets/images/5.jpg',
      rating: 4.7,
    ),
    WheelixService(
      name: 'Spot Paint Repair',
      category: 'Painting',
      description: 'Refresh small scratches and paint damage.',
      provider: 'Color Works',
      location: 'Maadi, Cairo',
      price: 1200,
      currency: 'EGP',
      durationMinutes: 180,
      imageAsset: 'assets/images/6.jpg',
      rating: 4.6,
    ),
    WheelixService(
      name: 'Battery Diagnostics',
      category: 'Electrical',
      description: 'Test your battery and charging system.',
      provider: 'Zibra Company',
      location: 'New Cairo',
      price: 300,
      currency: 'EGP',
      durationMinutes: 45,
      imageAsset: 'assets/images/2.jpg',
      rating: 4.8,
    ),
    WheelixService(
      name: 'Interior Detailing',
      category: 'Cleaning',
      description: 'Deep interior care for seats, carpets, and trim.',
      provider: 'Pak De Station',
      location: 'Maadi, Cairo',
      price: 420,
      currency: 'EGP',
      durationMinutes: 120,
      imageAsset: 'assets/images/1.jpg',
      rating: 4.9,
    ),
  ];
}
