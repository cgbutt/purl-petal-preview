import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding purl & petal boutique catalogue...");

  // Clear existing records to ensure fresh demo seed
  await prisma.localEmail.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.address.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.storeSetting.deleteMany();
  await prisma.adminUser.deleteMany();

  // 1. Categories
  const categories = [
    { name: "Bouquets", slug: "bouquets", description: "Bespoke handcrafted yarn bouquets that bloom eternally.", displayOrder: 1 },
    { name: "Flowers", slug: "flowers", description: "Individually wrapped stems and delicate botanical specimens.", displayOrder: 2 },
    { name: "Plushies", slug: "plushies", description: "Heirloom soft companions filled with comfort and warmth.", displayOrder: 3 },
    { name: "Accessories", slug: "accessories", description: "Artisanal crochet charms, keyrings, and everyday embellishments.", displayOrder: 4 },
    { name: "Seasonal", slug: "seasonal", description: "Festive decorations, Christmas heirlooms, and curated gift boxes.", displayOrder: 5 },
  ];

  const catMap = new Map<string, string>();
  for (const c of categories) {
    const created = await prisma.category.create({ data: c });
    catMap.set(c.slug, created.id);
  }

  // 2. The 10 Initial Products
  const seedProducts = [
    {
      title: "Forever Rose Bouquet",
      slug: "forever-rose-bouquet",
      categorySlug: "bouquets",
      pricePaise: 99900,
      compareAtPricePaise: 129900,
      isBestseller: true,
      isNew: false,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "A romantic bundle of everlasting crimson roses hand-crocheted from premium mercerized cotton.",
      description: "Crafted with quiet devotion, the Forever Rose Bouquet captures the timeless elegance of freshly plucked garden roses without the fleeting impermanence of cut flowers. Each petal is individually crocheted using double-mercerized combed cotton yarn, creating a velvety tactile finish. Elegantly enveloped in heavy cream kraft wrapping and secured with a ruby yarn ribbon.",
      materials: "100% Mercerized Combed Cotton Yarn, Floral Craft Wire Stems, Vintage Kraft Wrapping Paper, Satin Cord",
      careInstructions: "Keep away from direct prolonged moisture. Dust gently with a soft dry brush. Petals can be delicately reshaped with your fingertips.",
      image: "/products/forever-rose-bouquet.svg",
      variants: [
        { name: "Crimson Red", type: "Colour", value: "#B51F2A", sku: "FRB-RED-01", stock: 15 },
        { name: "Blush Pink", type: "Colour", value: "#E8A598", sku: "FRB-PNK-02", stock: 12 },
        { name: "Cream White", type: "Colour", value: "#F5EFE6", sku: "FRB-CRM-03", stock: 8 },
      ],
    },
    {
      title: "Pastel Mixed Bouquet",
      slug: "pastel-mixed-bouquet",
      categorySlug: "bouquets",
      pricePaise: 119900,
      compareAtPricePaise: 149900,
      isBestseller: true,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 2,
      shortDescription: "An ethereal melody of sunny daisies, lilac blossoms, and blush peonies wrapped in bespoke paper.",
      description: "Our studio's signature arrangement. The Pastel Mixed Bouquet brings the gentle calm of an English wildflower cottage directly to your sanctuary. Featuring a center sunlit daisy, French lavender sprigs, baby blue hydrangeas, and soft peach blossoms, wrapped in archival textured paper and tied with natural jute.",
      materials: "Combed Organic Cotton Yarn, Eco-friendly Jute Twine, Archival Neutral Paper Wrap",
      careInstructions: "Gently fluff petals after unboxing. Spot clean with cool damp cloth if necessary. Do not immerse in water.",
      image: "/products/pastel-mixed-bouquet.svg",
      variants: [
        { name: "Pastel Meadow (Multi)", type: "Colour", value: "#B8A7D9", sku: "PMB-MED-01", stock: 18 },
        { name: "Sunset Peach Blend", type: "Colour", value: "#F4ABA0", sku: "PMB-PCH-02", stock: 10 },
      ],
    },
    {
      title: "Individually Wrapped Flower",
      slug: "individually-wrapped-flower",
      categorySlug: "flowers",
      pricePaise: 24900,
      compareAtPricePaise: 29900,
      isBestseller: false,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "A singular botanical stem encased in clear protective cone wrap with a handwritten gift tag.",
      description: "A thoughtful, understated gesture. A single stem crochet blossom that never wilts. Perfect for birthdays, tokens of appreciation, teacher gifts, or simply adding a whisper of floral joy to your desk. Presented in clear protective packaging with natural twine.",
      materials: "Cotton Thread Yarn, Flexible Floral Stem, Clear Cellophane Sleeve, Jute Twine",
      careInstructions: "Avoid crushing the outer sleeve. Wipe stem gently if needed.",
      image: "/products/individually-wrapped-flower.svg",
      variants: [
        { name: "Blushing Peach Tulip", type: "Colour", value: "#F4ABA0", sku: "IWF-TLP-01", stock: 25 },
        { name: "Golden Sunflower", type: "Colour", value: "#E8B84B", sku: "IWF-SUN-02", stock: 30 },
        { name: "Lavender Sprig", type: "Colour", value: "#B8A7D9", sku: "IWF-LAV-03", stock: 20 },
      ],
    },
    {
      title: "Crochet Bag Charm",
      slug: "crochet-bag-charm",
      categorySlug: "accessories",
      pricePaise: 19900,
      compareAtPricePaise: 24900,
      isBestseller: false,
      isNew: false,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "Delightful mini strawberry and daisy charm with antique brass hardware for totes and handbags.",
      description: "Elevate your favorite canvas tote, backpack, or keys with our miniature crochet charms. Featuring a hand-stitched berry with French knot accents and a delicate dangling daisy, finished with a sturdy brass lobster claw clasp.",
      materials: "Mercerized Micro-Cotton Yarn, Hypoallergenic Fiberfill, Antique Brass Clasp",
      careInstructions: "Avoid submersion in laundry. Spot wipe metal hardware with a soft microfiber cloth.",
      image: "/products/crochet-bag-charm.svg",
      variants: [
        { name: "Wild Strawberry", type: "Colour", value: "#B51F2A", sku: "CBC-STR-01", stock: 35 },
        { name: "Pastel Lemon", type: "Colour", value: "#F9E79F", sku: "CBC-LMN-02", stock: 20 },
        { name: "Blueberry Bliss", type: "Colour", value: "#5DADE2", sku: "CBC-BLU-03", stock: 15 },
      ],
    },
    {
      title: "Mini Animal Plushie",
      slug: "mini-animal-plushie",
      categorySlug: "plushies",
      pricePaise: 44900,
      compareAtPricePaise: 54900,
      isBestseller: false,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 2,
      shortDescription: "A palm-sized honey bear companion knitted with high-density stitches and safety glass eyes.",
      description: "Hand-stitched in tight amigurumi spiral rounds, this miniature honey bear fits snugly in the palm of your hand. Accented with an embroidered red wool scarf and sweet blush cheeks, designed to accompany you through workdays and travels.",
      materials: "100% Premium Milk Cotton Yarn, Child-Safe Security Bead Eyes, Recycled Polyfill",
      careInstructions: "Spot wash with cold water. Allow to air dry completely.",
      image: "/products/mini-animal-plushie.svg",
      variants: [
        { name: "Honey Bear (Brown)", type: "Colour", value: "#C29668", sku: "MAP-BEA-01", stock: 14 },
        { name: "Marshmallow Bunny (White)", type: "Colour", value: "#F5EFE6", sku: "MAP-BUN-02", stock: 16 },
      ],
    },
    {
      title: "Emotional Support Companion",
      slug: "emotional-support-companion",
      categorySlug: "plushies",
      pricePaise: 29900,
      compareAtPricePaise: 39900,
      isBestseller: true,
      isNew: false,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "The viral handcrafted sprout companion holding an encouraging sign of affirmation.",
      description: "A little pocket friend for life's busy moments. Hand-crocheted from soothing yarn and holding a bespoke card that says 'You are blooming wonderfully'. Perfect as an uplifting surprise for a friend, study partner, or colleague.",
      materials: "Soft Textured Cotton, Recycled Kraft Cardboard Sign, Felt Rosy Cheeks",
      careInstructions: "Keep message card dry. Gently brush sprout if dusty.",
      image: "/products/emotional-support-companion.svg",
      variants: [
        { name: "Sprout Companion (You Are Blooming)", type: "Variant", value: "#6A8060", sku: "ESC-SPR-01", stock: 40 },
        { name: "Potato Companion (Doing Your Best)", type: "Variant", value: "#D2A679", sku: "ESC-POT-02", stock: 35 },
      ],
    },
    {
      title: "Matching Couple Plushies",
      slug: "matching-couple-plushies",
      categorySlug: "plushies",
      pricePaise: 89900,
      compareAtPricePaise: 109900,
      isBestseller: false,
      isNew: false,
      isMadeToOrder: true,
      productionDays: 3,
      shortDescription: "A handcrafted duo of cream and mocha bunnies joined by a magnetic red crochet heart.",
      description: "Symbolizing two souls entwined. Each set consists of two heirloom crochet bunnies—one in soft cream, one in rich mocha—with internal magnetic hearts that gently click together when brought near. Crafted to order with personalized anniversary cards available.",
      materials: "Organic Cotton Yarn, Rare-Earth Neodymium Magnets (Safely Encapsulated), Hypoallergenic Fill",
      careInstructions: "Keep away from high magnetic fields. Wipe gently with damp cloth.",
      image: "/products/matching-couple-plushies.svg",
      variants: [
        { name: "Cream & Mocha Duo", type: "Bundle", value: "#C4A893", sku: "MCP-CRM-01", stock: 10 },
        { name: "Twin Cream Duo", type: "Bundle", value: "#F5EFE6", sku: "MCP-TWN-02", stock: 6 },
      ],
    },
    {
      title: "Christmas Ornament Set",
      slug: "christmas-ornament-set",
      categorySlug: "seasonal",
      pricePaise: 49900,
      compareAtPricePaise: 64900,
      isBestseller: false,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "Artisanal holiday quartet featuring snowflake, red bauble, pine bell, and gingerbread star.",
      description: "Bring artisanal warmth to your evergreen boughs. This set of four heirloom tree ornaments is hand-crocheted in our studio with heirloom holiday motifs: classic snowflake, stitched red bauble, festive pine bell with golden bead, and gingerbread star.",
      materials: "Cotton Yarn, Metallic Gold Thread, Natural Jute Hanging Loops, Polished Brass Beads",
      careInstructions: "Store flat in tissue paper after the festive season.",
      image: "/products/christmas-ornament-set.svg",
      variants: [
        { name: "Traditional Festive (Set of 4)", type: "Colour", value: "#B51F2A", sku: "COS-FES-01", stock: 22 },
        { name: "Nordic Minimalist (Set of 4)", type: "Colour", value: "#FAF9F5", sku: "COS-NOR-02", stock: 18 },
      ],
    },
    {
      title: "Mini Christmas Tree",
      slug: "mini-christmas-tree",
      categorySlug: "seasonal",
      pricePaise: 59900,
      compareAtPricePaise: 79900,
      isBestseller: false,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 2,
      shortDescription: "Tiered pine-green crochet tree seated in a wooden pot with pearl ornaments and gold star.",
      description: "A tabletop holiday wonder. Hand-crocheted in three distinct ruffled bough tiers from forest green cotton yarn, adorned with hand-stitched pearl beads and crowned with a golden morning star. Fixed atop a handcrafted solid hardwood base.",
      materials: "Forest Green Cotton Yarn, Pearl Beads, Solid Sheesham Wood Stand, Gold Thread",
      careInstructions: "Wipe wooden pot with mineral oil occasionally. Dust foliage gently.",
      image: "/products/mini-christmas-tree.svg",
      variants: [
        { name: "Pine Green & Gold Star", type: "Colour", value: "#2E4F38", sku: "MCT-PIN-01", stock: 16 },
        { name: "Snow-Frosted Green", type: "Colour", value: "#467353", sku: "MCT-SNW-02", stock: 12 },
      ],
    },
    {
      title: "Secret Santa Gift Box",
      slug: "secret-santa-gift-box",
      categorySlug: "seasonal",
      pricePaise: 79900,
      compareAtPricePaise: 99900,
      isBestseller: true,
      isNew: true,
      isMadeToOrder: false,
      productionDays: 1,
      shortDescription: "Deluxe ready-to-gift kraft hamper with crochet flower stem, festive charm, and personalized note.",
      description: "The ultimate zero-hassle festive surprise. Carefully nestled inside a rigid embossed kraft hamper tied with our signature red wool bow. Contains an individually wrapped blossom, holiday bag charm, and an aromatic dried botanicals sachet. Completed with a custom wax-sealed gift note.",
      materials: "Recycled Kraft Box, Velvet Ribbon, Cotton Crochet Gifts, Dried Lavender Sachet",
      careInstructions: "Keep box away from direct dampness until gifted.",
      image: "/products/secret-santa-gift-box.svg",
      variants: [
        { name: "Classic Holiday Hamper", type: "Variant", value: "#B51F2A", sku: "SSG-CLS-01", stock: 20 },
        { name: "Deluxe Botanical Hamper", type: "Variant", value: "#2E4F38", sku: "SSG-DLX-02", stock: 15 },
      ],
    },
  ];

  for (const p of seedProducts) {
    const categoryId = catMap.get(p.categorySlug)!;
    const createdProduct = await prisma.product.create({
      data: {
        title: p.title,
        slug: p.slug,
        categoryId: categoryId,
        pricePaise: p.pricePaise,
        compareAtPricePaise: p.compareAtPricePaise,
        shortDescription: p.shortDescription,
        description: p.description,
        isBestseller: p.isBestseller,
        isNew: p.isNew,
        isMadeToOrder: p.isMadeToOrder,
        productionDays: p.productionDays,
        materials: p.materials,
        careInstructions: p.careInstructions,
      },
    });

    // Primary image
    await prisma.productImage.create({
      data: {
        productId: createdProduct.id,
        url: p.image,
        altText: `${p.title} - Handcrafted crochet`,
        isPrimary: true,
        displayOrder: 0,
      },
    });

    // Variants & Inventory
    let totalStock = 0;
    for (const v of p.variants) {
      totalStock += v.stock;
      const createdVariant = await prisma.productVariant.create({
        data: {
          productId: createdProduct.id,
          name: v.name,
          type: v.type,
          value: v.value,
          sku: v.sku,
          stock: v.stock,
          isAvailable: true,
        },
      });

      // Record initial inventory movement
      await prisma.inventoryMovement.create({
        data: {
          productId: createdProduct.id,
          variantId: createdVariant.id,
          changeQuantity: v.stock,
          reason: "INITIAL_SEED_RESTOCK",
        },
      });
    }

    // Overall Inventory record
    await prisma.inventory.create({
      data: {
        productId: createdProduct.id,
        stockQuantity: totalStock,
        reservedQuantity: 0,
        lowStockThreshold: 5,
      },
    });

    console.log(`Seeded product: ${p.title} (₹${p.pricePaise / 100})`);
  }

  // 3. Test Coupons
  await prisma.coupon.createMany({
    data: [
      {
        code: "WELCOME10",
        description: "10% off your entire boutique order",
        discountPercentage: 10,
        minSpendPaise: 0,
        maxUses: 1000,
        isActive: true,
      },
      {
        code: "PETAL50",
        description: "₹50 flat reduction on orders above ₹499",
        discountPaise: 5000,
        minSpendPaise: 49900,
        maxUses: 500,
        isActive: true,
      },
      {
        code: "FREESHIP",
        description: "Complimentary domestic dispatch without minimum spend",
        discountPaise: 0,
        freeShipping: true,
        maxUses: 200,
        isActive: true,
      },
    ],
  });

  // 4. Store Settings
  await prisma.storeSetting.createMany({
    data: [
      { key: "store_name", value: "Purl & Petal", description: "Boutique brand name" },
      { key: "standard_shipping_fee_paise", value: "7900", description: "Standard shipping rate in paise (₹79)" },
      { key: "free_shipping_threshold_paise", value: "99900", description: "Free shipping threshold in paise (₹999)" },
      { key: "brand_red_hex", value: "#8B1E36", description: "Primary cranberry accent color" },
      { key: "support_email", value: "concierge@purlandpetal.com", description: "Customer care email" },
      ...(process.env.SELLER_NOTIFICATION_EMAIL
        ? [{ key: "seller_notification_email", value: process.env.SELLER_NOTIFICATION_EMAIL, description: "Seller order notification inbox" }]
        : []),
    ],
  });

  // 5. Optional Seed Admin User (only when ADMIN_SEED_PASSWORD is explicitly provided in env)
  if (process.env.ADMIN_SEED_PASSWORD) {
    const crypto = await import("crypto");
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(process.env.ADMIN_SEED_PASSWORD, salt, 64).toString("hex");
    await prisma.adminUser.create({
      data: {
        email: process.env.ADMIN_SEED_EMAIL || "owner@purlandpetal.com",
        name: "Boutique Curator",
        passwordHash: `${salt}:${derived}`,
        role: "SUPER_ADMIN",
      },
    });
  }

  // 6. Audit Log
  await prisma.auditLog.create({
    data: {
      action: "DATABASE_SEEDED",
      entityType: "SYSTEM",
      entityId: "init",
      details: "Database successfully seeded with 10 initial handmade crochet products and test coupons.",
      performedBy: "seed_script",
    },
  });

  console.log("Database seeded successfully with all 10 products!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

