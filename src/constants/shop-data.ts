// Made by scripts/shop/build.py from the public pages of seznik.in. Do not edit by hand.
import type { StoreProduct } from './store';

/** The day the prices were read. */
export const PRICES_READ = '2026-12-29';

export const SHOP_PRODUCTS: StoreProduct[] = [
  {
    "id": "a4-lite",
    "name": "A4 Lite printer",
    "category": "a4",
    "fits": "a4",
    "tagline": "Slim A4 printer for home, office and travel",
    "points": [
      "Prints A4 without ink or toner",
      "Bluetooth and USB",
      "Works with Android, iOS and laptops",
      "203 dpi",
      "1 year warranty"
    ],
    "badge": "Popular",
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 8999,
        "image": "a4-lite",
        "amazon": "https://www.amazon.in/dp/B0DZ1JYX3G",
        "page": "portable-a4-printer-bluetooth-inkless-thermal-printer-usb-bluetooth-compatible-with-android-ios-laptop-1-year-warranty-lite-203dpi-black"
      }
    ]
  },
  {
    "id": "a4-classic",
    "name": "A4 Classic printer",
    "category": "a4",
    "fits": "a4",
    "tagline": "A4 printing you can carry",
    "points": [
      "Prints A4 without ink or toner",
      "Bluetooth and USB",
      "Works with Android, iOS and laptops",
      "203 dpi",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "White",
        "price": 9999,
        "image": "a4-classic-1",
        "amazon": "https://www.amazon.in/dp/B0DFHTV8W5",
        "page": "seznik-portable-wireless-inkless-a4-paper-printer-portable-mini-printer-usb-bluetooth-printer-compatible-with-android-ios-mobile-laptop-1year-warranty-classic-203dpi-white"
      },
      {
        "id": "2",
        "label": "Black",
        "price": 9999,
        "image": "a4-classic-2",
        "amazon": "https://www.amazon.in/dp/B0CVVY3FLK",
        "page": "seznik-portable-a4-printer-wireless-inkless-for-professionals-tavel-mini-printer-usb-bluetooth-printer-compatible-with-android-ios-laptop-1-year-warranty-classic-203dpi-black"
      }
    ]
  },
  {
    "id": "a4-rolls",
    "name": "A4 paper rolls",
    "category": "a4",
    "fits": "a4",
    "tagline": "Refill rolls for A4 printers",
    "points": [
      "210 mm wide, 30 mm across",
      "For portable A4 thermal printers"
    ],
    "badge": "Refill",
    "options": [
      {
        "id": "1",
        "label": "2 rolls",
        "price": 284,
        "image": "a4-rolls",
        "amazon": "https://www.amazon.in/dp/B0D1WSMXZQ",
        "page": "seznik-a4-thermal-paper-roll-printing-paper-210-x-%CF%8630mm-2-rolls-8-inch-paper-for-a4-portable-thermal-printer-a4-rolled-thermal-paper"
      }
    ]
  },
  {
    "id": "a4-sheets",
    "name": "A4 paper sheets",
    "category": "a4",
    "fits": "a4",
    "tagline": "Joined A4 sheets, 200 in a pack",
    "points": [
      "210 mm wide",
      "200 continuous sheets",
      "For portable A4 thermal printers"
    ],
    "badge": "Refill",
    "options": [
      {
        "id": "1",
        "label": "200 sheets",
        "price": 682,
        "image": "a4-sheets",
        "amazon": "https://www.amazon.in/dp/B0D3C7J8ND",
        "page": "seznik-a4-thermal-papers-printing-paper-210-mm-width-200-sheets-8-inch-paper-for-a4-portable-thermal-printer-a4-thermal-paper"
      }
    ]
  },
  {
    "id": "minix",
    "name": "MiniX",
    "category": "mini",
    "fits": "2in",
    "tagline": "Pocket printer for notes, photos and stickers",
    "points": [
      "Prints without ink",
      "Bluetooth, Android and iOS",
      "2 inch paper",
      "1 year warranty"
    ],
    "badge": "Popular",
    "options": [
      {
        "id": "1",
        "label": "Green",
        "price": 2098,
        "image": "minix-1",
        "amazon": "https://www.amazon.in/dp/B0DG98Q4HD",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-minix-green-1"
      },
      {
        "id": "2",
        "label": "Blue",
        "price": 2399,
        "image": "minix-2",
        "amazon": "https://amzn.in/d/6LfSm3y",
        "page": "seznik-mini-wireless-monochrome-home-inkjet-printers-inkless-bluetooth-portable-pocket-printer-compatible-with-android-ios-mobile-1-year-warranty-minix-blue"
      },
      {
        "id": "3",
        "label": "White",
        "price": 2089,
        "image": "minix-3",
        "amazon": "https://www.amazon.in/dp/B0DG98Q4HD",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-minix-white"
      },
      {
        "id": "4",
        "label": "Pink",
        "price": 2399,
        "image": "minix-4",
        "amazon": "https://www.amazon.in/dp/B0DK5QRWV3",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-minix-pink"
      }
    ]
  },
  {
    "id": "mini-ultra-hd",
    "name": "Mini Ultra HD",
    "category": "mini",
    "fits": "2in",
    "tagline": "Sharper 304 dpi pocket prints",
    "points": [
      "304 dpi",
      "Prints without ink",
      "Bluetooth, Android and iOS",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Green",
        "price": 3049,
        "image": "mini-ultra-hd",
        "amazon": "https://www.amazon.in/dp/B0CW835TVC",
        "page": "seznik-mini-printer-ultra-hd-wireless-print-304-dpi-inkless-portable-monochrome-home-inkjet-printers-bluetooth-printer-compatible-with-android-ios-1-year-warranty-mini-ultrahd-green"
      }
    ]
  },
  {
    "id": "eon",
    "name": "EON",
    "category": "mini",
    "fits": "2in",
    "tagline": "Rounded pocket printer",
    "points": [
      "Prints without ink",
      "Bluetooth, Android and iOS",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Phantom Blue",
        "price": 1749,
        "image": "eon-1",
        "amazon": "https://www.amazon.in/dp/B0DVT7284B",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-eon-phantomblue"
      },
      {
        "id": "2",
        "label": "Stealth Velvet",
        "price": 1749,
        "image": "eon-2",
        "amazon": "https://www.amazon.in/dp/B0DVT7284B",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-eon-stealth-velvet"
      }
    ]
  },
  {
    "id": "echo",
    "name": "Echo",
    "category": "mini",
    "fits": "2in",
    "tagline": "Pocket printer in two bold colours",
    "points": [
      "Prints without ink",
      "Bluetooth, Android and iOS",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Golden Yellow",
        "price": 1861,
        "image": "echo-1",
        "amazon": "https://www.amazon.in/dp/B0DYLWNBLJ",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-echo-goldenyellow"
      },
      {
        "id": "2",
        "label": "Stone Gray",
        "price": 1861,
        "image": "echo-2",
        "amazon": "https://www.amazon.in/dp/B0DYLQ18RB",
        "page": "seznik-mini-printer-inkless-thermal-bluetooth-portable-printer-compatible-android-ios-mobile-1-year-warranty-echo-goldenyellow-copy"
      }
    ]
  },
  {
    "id": "nexa",
    "name": "Nexa",
    "category": "mini",
    "fits": "2in",
    "tagline": "Stickers, doodles and notes in 304 dpi",
    "points": [
      "304 dpi",
      "Prints without ink",
      "Android, iOS and Windows"
    ],
    "options": [
      {
        "id": "1",
        "label": "Blue",
        "price": 3300,
        "image": "nexa",
        "amazon": "https://www.amazon.in/dp/B0GZBDBS6L",
        "page": "seznik-nexa-mini-printer-for-mobile-bluetooth-portable-mini-thermal-printer-304-dpi-inkless-sticker-image-labels-doodle-notes-printer-mobile-printing-for-android-ios-windows"
      }
    ]
  },
  {
    "id": "neo-camera",
    "name": "Neo camera printer",
    "category": "mini",
    "fits": "2in",
    "tagline": "Click a photo and print it at once",
    "points": [
      "Camera and printer in one",
      "Prints without ink",
      "Bluetooth, Android and iOS"
    ],
    "badge": "For kids",
    "options": [
      {
        "id": "1",
        "label": "Blue",
        "price": 3063,
        "image": "neo-camera-1",
        "amazon": "https://www.amazon.in/dp/B0DYKN8XX3",
        "page": "seznik-mini-camera-printer-click-photo-print-inkless-bluetooth-hd-print-android-ios-instant-print-neo-blue"
      },
      {
        "id": "2",
        "label": "Pink",
        "price": 3063,
        "image": "neo-camera-2",
        "amazon": "https://www.amazon.in/dp/B0DYL7JQY5",
        "page": "seznik-mini-camera-printer-click-photo-print-inkless-bluetooth-hd-print-android-ios-instant-print-neo-pink"
      }
    ]
  },
  {
    "id": "josh",
    "name": "Josh label printer",
    "category": "label",
    "fits": "2in",
    "tagline": "Price tags, barcodes and jewellery labels",
    "points": [
      "Labels up to 2 inch",
      "Rechargeable, Bluetooth",
      "Prints from Excel files",
      "1 year warranty"
    ],
    "badge": "Popular",
    "options": [
      {
        "id": "1",
        "label": "Grey",
        "price": 2977,
        "image": "josh",
        "amazon": "https://www.amazon.in/dp/B0CVF9YPPD",
        "page": "seznik-josh-bluetooth-thermal-label-printer-inkless-mini-rechargeable-mrp-barcode-excel-file-print-cloud-mobile-desktop-jewellery-round-labels-2-inch-print-free-app-1-year-warranty"
      }
    ]
  },
  {
    "id": "tej",
    "name": "Tej label printer",
    "category": "label",
    "fits": "2in",
    "tagline": "Small label printer for shop and home",
    "points": [
      "58 mm (2 inch)",
      "Bluetooth, mobile and desktop",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Blue",
        "price": 2646,
        "image": "tej",
        "amazon": "https://www.amazon.in/dp/B0F1HDRSF1",
        "page": "tej-bluetooth-mini-thermal-label-printer-for-business-office-home-students-inkless-thermal-mobile-desktop-compatible-58-mm-2-inches-1-year-warranty-tej-label-printer"
      }
    ]
  },
  {
    "id": "dev",
    "name": "Dev label and receipt printer",
    "category": "label",
    "fits": "2in",
    "tagline": "Labels and receipts from one printer",
    "points": [
      "Prints up to 2 inch",
      "203 dpi, Bluetooth",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 3398,
        "image": "dev",
        "amazon": "https://www.amazon.in/dp/B0FJ7QX6NQ",
        "page": "seznik-dev-bluetooth-thermal-label-receipt-printer-for-business-inkless-mini-203-dpi-mobile-desktop-compatible-upto-2-inch-print-lifetime-free-label-print-app-1-year-warranty"
      }
    ]
  },
  {
    "id": "veer",
    "name": "Veer receipt printer",
    "category": "label",
    "fits": "2in",
    "tagline": "Pocket billing for shops and restaurants",
    "points": [
      "58 mm receipts",
      "Bluetooth and USB",
      "2000 mAh, rechargeable",
      "1 year warranty"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 2194,
        "image": "veer",
        "amazon": "https://www.amazon.in/dp/B0F3FFM7N9",
        "page": "veer-bluetooth-usb-thermal-receipt-printer-58-mm-rechargeable-inkless-mobile-desktop-compatible-veer-receipt-printer"
      }
    ]
  },
  {
    "id": "ved",
    "name": "Ved shipping label printer",
    "category": "label",
    "fits": "4in",
    "tagline": "Courier labels from 1 to 4 inch",
    "points": [
      "4 × 6 inch labels",
      "203 dpi, Bluetooth and USB",
      "Android, iOS, Mac and Windows",
      "1 year warranty",
      "Does not work with Amazon Seller Flex"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 7999,
        "image": "ved",
        "amazon": "https://www.amazon.in/dp/B0HK45HM11",
        "page": "seznik-ved-4x6-bluetooth-shipping-label-printer-for-ecommerce-direct-thermal-1-4-inch-203-dpi-wireless-usb-free-app-software-barcode-android-ios-mac-win-1yr-warranty-no-seller-flex"
      }
    ]
  },
  {
    "id": "shakti",
    "name": "Shakti shipping label printer",
    "category": "label",
    "fits": "4in",
    "tagline": "4 × 6 labels and smaller sizes",
    "points": [
      "Adjustable label size",
      "Bluetooth and USB",
      "1 year warranty",
      "Does not work with Amazon Seller Flex"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 8999,
        "image": "shakti",
        "amazon": "https://www.amazon.in/dp/B0DYNS66BT",
        "page": "shakti-shipping-label-printer-4-6-label-adjustable-label-size-print-bluetooth-usb-connect-inkless-thermal-print-from-mobile-laptop-does-not-support-seller-flex-1year-warranty"
      }
    ]
  },
  {
    "id": "labelx",
    "name": "LabelX shipping bundle",
    "category": "label",
    "fits": "4in",
    "tagline": "Printer, roll holder and 400 labels",
    "points": [
      "4 × 6 inch labels",
      "Bluetooth and USB",
      "Roll holder and 400 labels in the box"
    ],
    "badge": "Bundle",
    "options": [
      {
        "id": "1",
        "label": "Bundle",
        "price": 9483,
        "image": "labelx",
        "amazon": "https://www.amazon.in/dp/B0GZG4R46S",
        "page": "seznik-labelx-shipping-label-printer-bundle-with-roll-holder-4x6-thermal-labels-bluetooth-usb-inkless-printer-400-labels-for-amazon-meesho-courier-barcode-printing"
      }
    ]
  },
  {
    "id": "tejas",
    "name": "Tejas shipping label printer",
    "category": "label",
    "fits": "4in",
    "tagline": "304 dpi labels for online sellers",
    "points": [
      "304 dpi",
      "USB and Bluetooth",
      "1 year warranty",
      "Does not work with Amazon Seller Flex"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 14499,
        "image": "tejas",
        "amazon": "https://www.amazon.in/dp/B0GZ9XFWZX",
        "page": "seznik-tejas-shipping-label-printer-304-dpi-hd-print-usb-bluetooth-direct-thermal-label-printer-for-e-commerce-mrp-sticker-jewellery-excel-barcode-1-year-warranty-no-sellerflex"
      }
    ]
  },
  {
    "id": "rudra",
    "name": "Rudra label printer",
    "category": "label",
    "fits": "4in",
    "tagline": "Direct thermal and ribbon printing",
    "points": [
      "304 dpi",
      "USB, Bluetooth and Wi-Fi",
      "Direct thermal and thermal transfer",
      "1 year warranty",
      "Does not work with Amazon Seller Flex"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": 19449,
        "image": "rudra",
        "amazon": "https://www.amazon.in/dp/B0GZ8GJ472",
        "page": "seznik-rudra-thermal-label-printer-direct-thermal-transfer-e-commerce-304-dpi-hd-print-usb-bluetooth-wifi-shipping-jewellery-excel-print-mrp-barcode-1-year-warranty-no-sellerflex"
      }
    ]
  },
  {
    "id": "mini-rolls-white",
    "name": "White mini rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Everyday paper for pocket printers",
    "points": [
      "57 mm wide",
      "Not sticky",
      "For 2 inch mini printers"
    ],
    "badge": "Refill",
    "options": [
      {
        "id": "1",
        "label": "1 roll",
        "price": 119,
        "image": "mini-rolls-white-1",
        "amazon": "https://www.amazon.in/dp/B0FVTKKDLM",
        "page": "seznik-non-sticky-thermal-paper-rolls-57mm-width-2-inch-thermal-paper-for-mini-printer-pack-of-1"
      },
      {
        "id": "2",
        "label": "5 rolls",
        "price": 299,
        "image": "mini-rolls-white-2",
        "amazon": "https://www.amazon.in/dp/B0D3WNFHG6",
        "page": "seznik-non-sticky-thermal-paper-rolls-57mm-width-2-inch-thermal-paper-for-mini-printer-white-57mm-width-continuous-non-sticky-roll-pack-of-5"
      },
      {
        "id": "3",
        "label": "10 rolls",
        "price": 459,
        "image": "mini-rolls-white-3",
        "amazon": "https://www.amazon.in/dp/B0DZ1GZFNQ",
        "page": "seznik-non-sticky-thermal-paper-rolls-57mm-width-2-inch-thermal-paper-for-mini-printer-white-57mm-width-continuous-non-sticky-roll-pack-of-10"
      }
    ]
  },
  {
    "id": "mini-rolls-sticky",
    "name": "White sticky mini rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Print, peel and stick",
    "points": [
      "57 mm wide",
      "Self-adhesive",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "1 roll",
        "price": 113,
        "image": "mini-rolls-sticky-1",
        "amazon": "https://www.amazon.in/dp/B0FVTKQY42",
        "page": "seznik-sticky-adhesive-thermal-paper-rolls-continuous-57mm-width-2-inch-thermal-paper-for-mini-thermal-printer-pack-of-1"
      },
      {
        "id": "2",
        "label": "5 rolls",
        "price": 342,
        "image": "mini-rolls-sticky-2",
        "amazon": "https://www.amazon.in/dp/B0D3WXLSPZ",
        "page": "seznik-sticky-adhesive-thermal-paper-rolls-continuous-57mm-width-thermal-paper-2-inch-thermal-paper-for-mini-thermal-printer-white-57mm-width-continuous-sticky-roll-pack-of-5"
      },
      {
        "id": "3",
        "label": "10 rolls",
        "price": 570,
        "image": "mini-rolls-sticky-3",
        "amazon": "https://www.amazon.in/dp/B0D8N8G1L7",
        "page": "seznik-sticky-adhesive-thermal-paper-rolls-continuous-57mm-width-2-inch-thermal-paper-for-mini-thermal-printers-white-57mm-width-continuous-sticky-pack-of-10-roll"
      }
    ]
  },
  {
    "id": "mini-rolls-colour-sticky",
    "name": "Colour sticky mini rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Bright stickers in six colours",
    "points": [
      "57 mm wide",
      "Self-adhesive",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "6 colours",
        "price": 380,
        "image": "mini-rolls-colour-sticky-1",
        "amazon": "https://www.amazon.in/dp/B0DYL5N75M",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-continuous-57mm-width-paper-for-mini-thermal-printers-exclusivecolor-57mm-width-continuous-sticky-roll-pack-of-6"
      },
      {
        "id": "2",
        "label": "Yellow",
        "price": 113,
        "image": "mini-rolls-colour-sticky-2",
        "amazon": "https://www.amazon.in/dp/B0FVVW9GKD",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-yellow-color-pack-of-1"
      },
      {
        "id": "3",
        "label": "Green",
        "price": 119,
        "image": "mini-rolls-colour-sticky-3",
        "amazon": "https://www.amazon.in/dp/B0FVVXPFST",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-green-color-pack-of-1"
      },
      {
        "id": "4",
        "label": "Purple",
        "price": 119,
        "image": "mini-rolls-colour-sticky-4",
        "amazon": "https://www.amazon.in/dp/B0FVVXJQYS",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-purple-color-pack-of-1"
      },
      {
        "id": "5",
        "label": "Orange",
        "price": 119,
        "image": "mini-rolls-colour-sticky-5",
        "amazon": "https://www.amazon.in/dp/B0FVVXS498",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-orange-color-pack-of-1"
      },
      {
        "id": "6",
        "label": "Pink",
        "price": 119,
        "image": "mini-rolls-colour-sticky-6",
        "amazon": "https://www.amazon.in/dp/B0FVVVBXJG",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-pink-color-pack-of-1"
      },
      {
        "id": "7",
        "label": "Cyan",
        "price": 119,
        "image": "mini-rolls-colour-sticky-7",
        "amazon": "https://www.amazon.in/dp/B0FVVX9Z1S",
        "page": "seznik-sticky-adhesive-2-inch-thermal-paper-rolls-for-mini-thermal-printers-cyan-color-pack-of-1"
      }
    ]
  },
  {
    "id": "mini-rolls-colour",
    "name": "Colour mini rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Pastel paper for notes and lists",
    "points": [
      "57 mm wide",
      "Not sticky",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "6 rolls",
        "price": 330,
        "image": "mini-rolls-colour",
        "amazon": "https://www.amazon.in/dp/B0D3X3VG6R",
        "page": "non-sticky-thermal-paper-rolls-non-adhesive-continuous-57mm-width-thermal-paper-2-inch-thermal-paper-for-mini-thermal-printer-multicolour-57mm-width-continuous-non-sticky-roll-pack-of-6"
      }
    ]
  },
  {
    "id": "mini-rolls-matt",
    "name": "Matt sticky mini rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Made for study notes",
    "points": [
      "55 mm wide",
      "Self-adhesive, matt",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "5 rolls",
        "price": 392,
        "image": "mini-rolls-matt",
        "amazon": "https://www.amazon.in/dp/B0FQ3S78G4",
        "page": "seznik-matt-sticky-thermal-paper-rolls-55-mm-width-2-inch-thermal-paper-for-study-notes-compatible-with-mini-thermal-printer-matt-sticky-5-rolls"
      }
    ]
  },
  {
    "id": "mini-rolls-clear",
    "name": "Transparent sticky rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Clear stickers for journals and jars",
    "points": [
      "57 mm wide",
      "Self-adhesive, see-through",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "1 roll",
        "price": 122,
        "image": "mini-rolls-clear-1",
        "amazon": "https://www.amazon.in/dp/B0FVTQF5MJ",
        "page": "seznik-transparent-sticky-thermal-paper-rolls-57mm-width-2-inch-thermal-paper-for-mini-thermal-printer-transparent-sticky-1-rolls"
      },
      {
        "id": "2",
        "label": "3 rolls",
        "price": 426,
        "image": "mini-rolls-clear-2",
        "amazon": "https://www.amazon.in/dp/B0DW53R1QS",
        "page": "seznik-transparent-sticky-thermal-paper-rolls-57mm-width-2-inch-thermal-paper-for-mini-thermal-printer-transparent-sticky-3-rolls"
      }
    ]
  },
  {
    "id": "mini-rolls-magic",
    "name": "Magic paper rolls",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Translucent self-adhesive paper",
    "points": [
      "57 mm wide",
      "Self-adhesive, translucent",
      "For most 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "1 roll",
        "price": null,
        "image": "mini-rolls-magic-1",
        "amazon": "https://www.amazon.in/dp/B0FVTLN856",
        "page": "seznik-magic-paper-translucent-self-adhesive-thermal-paper-rolls-continuous-57mm-width-2-inch-compatible-with-mini-printers-pack-of-1-roll"
      },
      {
        "id": "2",
        "label": "3 rolls",
        "price": 399,
        "image": "mini-rolls-magic-2",
        "amazon": "https://www.amazon.in/dp/B0DKF6JGM2",
        "page": "seznik-magic-paper-translucent-self-adhesive-thermal-paper-rolls-continuous-57mm-width-2-inch-compatible-with-most-mini-printers-pack-of-3-rolls"
      }
    ]
  },
  {
    "id": "mini-rolls-bundle",
    "name": "Mini roll bundle",
    "category": "rolls",
    "fits": "2in",
    "tagline": "Several kinds of paper in one pack",
    "points": [
      "For MiniX, NanoX and other mini printers",
      "Continuous rolls"
    ],
    "badge": "Bundle",
    "options": [
      {
        "id": "1",
        "label": "Bundle",
        "price": 499,
        "image": "mini-rolls-bundle",
        "amazon": "https://www.amazon.in/dp/B0GHS6ZRMF",
        "page": "seznik-multi-type-thermal-roll-paper-bundle-for-mini-printer-model-minix-nanox-and-other-mini-thermal-printers-premium-continuous-thermal-paper-rolls-for-home-business-use"
      }
    ]
  },
  {
    "id": "labels-white",
    "name": "White labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Price tags, names and barcodes",
    "points": [
      "Self-adhesive",
      "For 2 inch label printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "50 × 15 mm · 400",
        "price": 141,
        "image": "labels-white-1",
        "amazon": "https://www.amazon.in/dp/B0FVW2KX42",
        "page": "seznik-sticky-thermal-lables-label-roll-paper-2-inch-thermal-labels-for-mini-thermal-label-printer-1-roll-printer-not-included-50mmx15mm-400-lables"
      },
      {
        "id": "2",
        "label": "50 × 15 mm · 2000",
        "price": 331,
        "image": "labels-white-2",
        "amazon": "https://www.amazon.in/dp/B0D3XMVKZD",
        "page": "seznik-sticky-thermal-lables-50mmx15mm-label-roll-paper-2-inch-self-adhesive-thermal-paper-for-mini-thermal-printer-pos-receipt-machine-pack-of-5-rolls-2000-labels"
      },
      {
        "id": "3",
        "label": "50 × 25 mm · 1 roll",
        "price": 141,
        "image": "labels-white-3",
        "amazon": "https://www.amazon.in/dp/B0FVW4SGSP",
        "page": "seznik-thermal-lables-50mmx25mm-label-roll-paper-2-inch-self-adhesive-label-for-thermal-printer-printer-not-included-white-50mmx25mm-thermal-label-roll-pack-of-1"
      },
      {
        "id": "4",
        "label": "50 × 25 mm · 1250",
        "price": 347,
        "image": "labels-white-4",
        "amazon": "https://www.amazon.in/dp/B0DNFH3WM7",
        "page": "seznik-thermal-lables-50mmx25mm-label-roll-paper-2-inch-self-adhesive-thermal-paper-for-thermal-printer-printer-not-included-white-50mmx25mm-1250-labels"
      },
      {
        "id": "5",
        "label": "50 × 30 mm · 200",
        "price": 141,
        "image": "labels-white-5",
        "amazon": "https://www.amazon.in/dp/B0FVW3PN7B",
        "page": "seznik-thermal-lables-50mmx30mm-labels-2-inch-self-adhesive-thermal-labels-for-thermal-printer-printer-not-included-50mmx30mm-200-lables"
      },
      {
        "id": "6",
        "label": "50 × 30 mm · 1000",
        "price": 347,
        "image": "labels-white-6",
        "amazon": "https://www.amazon.in/dp/B0D3WYZKHF",
        "page": "seznik-thermal-lables-50mmx30mm-labels-2-inch-self-adhesive-thermal-labels-for-thermal-printer-printer-not-included-50mmx30mm-1000-lables"
      },
      {
        "id": "7",
        "label": "50 × 50 mm · 150",
        "price": 141,
        "image": "labels-white-7",
        "amazon": "https://www.amazon.in/dp/B0FVW9G4FX",
        "page": "seznik-thermal-lables-50mmx50mm-label-roll-paper-2-inch-self-adhesive-thermal-paper-for-mini-printer-white-50mmx50mm-150-labels"
      },
      {
        "id": "8",
        "label": "50 × 50 mm · 750",
        "price": 370,
        "image": "labels-white-8",
        "amazon": "https://www.amazon.in/dp/B0F6LQSLPZ",
        "page": "seznik-thermal-lables-50mmx50mm-label-roll-paper-2-inch-self-adhesive-thermal-paper-for-mini-printer-white-50mmx50mm-750-labels"
      },
      {
        "id": "9",
        "label": "50 × 75 mm · 90",
        "price": 141,
        "image": "labels-white-9",
        "amazon": "https://www.amazon.in/dp/B0FVWB3527",
        "page": "seznik-thermal-sticky-labels-50x75-mm-white-pack-of-1-rolls-50mmx75mm-90-lables"
      },
      {
        "id": "10",
        "label": "50 × 75 mm · 450",
        "price": 399,
        "image": "labels-white-10",
        "amazon": "https://www.amazon.in/dp/B0F8L8K7QG",
        "page": "seznik-thermal-sticky-labels-50x75-mm-white-pack-of-5-rolls-50mmx75mm-450-lables"
      }
    ]
  },
  {
    "id": "labels-waterproof",
    "name": "Waterproof labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Do not tear, made for bottles and boxes",
    "points": [
      "Waterproof and non-tearable",
      "Self-adhesive",
      "For 2 inch label printers"
    ],
    "badge": "Popular",
    "options": [
      {
        "id": "1",
        "label": "25 × 15 mm · 2500",
        "price": 399,
        "image": "labels-waterproof-1",
        "amazon": "https://www.amazon.in/dp/B0FK2X6VYF",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-25mmx15mm-2500-lables"
      },
      {
        "id": "2",
        "label": "50 × 15 mm · 250",
        "price": 141,
        "image": "labels-waterproof-2",
        "amazon": "https://www.amazon.in/dp/B0FVW9WHCF",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-250-lables"
      },
      {
        "id": "3",
        "label": "50 × 15 mm · 500",
        "price": 303,
        "image": "labels-waterproof-3",
        "amazon": "https://www.amazon.in/dp/B0F3PF8CPD",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-500-lables-500-labels"
      },
      {
        "id": "4",
        "label": "50 × 15 mm · 1250",
        "price": 399,
        "image": "labels-waterproof-4",
        "amazon": "https://www.amazon.in/dp/B0F2GT7FN8",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-1250-lables-1250-labels"
      },
      {
        "id": "5",
        "label": "50 × 25 mm · 250",
        "price": 141,
        "image": "labels-waterproof-5",
        "amazon": "https://www.amazon.in/dp/B0FVW91GH9",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx25mm-250-lables"
      },
      {
        "id": "6",
        "label": "50 × 25 mm · 500",
        "price": 361,
        "image": "labels-waterproof-6",
        "amazon": "https://www.amazon.in/dp/B0F3LXS68W",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx25mm-500-lables-500-labels"
      },
      {
        "id": "7",
        "label": "50 × 50 mm · 150",
        "price": 151,
        "image": "labels-waterproof-7",
        "amazon": "https://www.amazon.in/dp/B0FVW6MQQ5",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-150-lables"
      },
      {
        "id": "8",
        "label": "50 × 50 mm · 750",
        "price": 399,
        "image": "labels-waterproof-8",
        "amazon": "https://www.amazon.in/dp/B0F6LQNQ3D",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-750-lables"
      }
    ]
  },
  {
    "id": "labels-silver",
    "name": "Silver waterproof labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Metallic look for products and assets",
    "points": [
      "Waterproof and non-tearable",
      "Self-adhesive",
      "For 2 inch label printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "50 × 30 mm · 250",
        "price": 170,
        "image": "labels-silver-1",
        "amazon": "https://www.amazon.in/dp/B0FVW94YBH",
        "page": "seznik-silver-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx30mm-250-lables"
      },
      {
        "id": "2",
        "label": "50 × 30 mm · 1250",
        "price": 664,
        "image": "labels-silver-2",
        "amazon": "https://www.amazon.in/dp/B0FRNQ97B8",
        "page": "seznik-silver-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx30mm-1250-lables"
      },
      {
        "id": "3",
        "label": "50 × 75 mm · 100",
        "price": 160,
        "image": "labels-silver-3",
        "amazon": "https://www.amazon.in/dp/B0FVW7LGBQ",
        "page": "seznik-silver-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx75mm-100-lables"
      },
      {
        "id": "4",
        "label": "50 × 75 mm · 500",
        "price": 664,
        "image": "labels-silver-4",
        "amazon": "https://www.amazon.in/dp/B0FQ3RQCQT",
        "page": "seznik-silver-waterproof-non-tearable-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx75mm-500-lables"
      }
    ]
  },
  {
    "id": "labels-colour",
    "name": "Colour labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Sort stock by colour",
    "points": [
      "Waterproof and non-tearable",
      "Self-adhesive",
      "For 2 inch label printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "50 × 15 mm · Red",
        "price": 389,
        "image": "labels-colour-1",
        "amazon": "https://www.amazon.in/dp/B0GX6ZVY77",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-1250-lables-red"
      },
      {
        "id": "2",
        "label": "50 × 15 mm · Blue",
        "price": 389,
        "image": "labels-colour-2",
        "amazon": "https://www.amazon.in/dp/B0GX725Z7H",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-1250-lables-royal-blue"
      },
      {
        "id": "3",
        "label": "50 × 15 mm · Yellow",
        "price": 389,
        "image": "labels-colour-3",
        "amazon": "https://www.amazon.in/dp/B0GX6K4CGN",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx15mm-1250-lables-yellow"
      },
      {
        "id": "4",
        "label": "50 × 25 mm · Red",
        "price": 399,
        "image": "labels-colour-4",
        "amazon": "https://www.amazon.in/dp/B0GX6L5R38",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx25mm-1250-lables-red"
      },
      {
        "id": "5",
        "label": "50 × 25 mm · Blue",
        "price": 399,
        "image": "labels-colour-5",
        "amazon": "https://www.amazon.in/dp/B0GX6SV75K",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx25mm-1250-lables-royal-blue"
      },
      {
        "id": "6",
        "label": "50 × 25 mm · Yellow",
        "price": 399,
        "image": "labels-colour-6",
        "amazon": "https://www.amazon.in/dp/B0F8L1JNKF",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx25mm-1250-lables-yellow"
      },
      {
        "id": "7",
        "label": "50 × 50 mm · Pink",
        "price": 389,
        "image": "labels-colour-7",
        "amazon": "https://www.amazon.in/dp/B0F8MZCJ9Y",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-500-lables-pastel-pink"
      },
      {
        "id": "8",
        "label": "50 × 50 mm · Blue",
        "price": 389,
        "image": "labels-colour-8",
        "amazon": "https://www.amazon.in/dp/B0F8N2XKW1",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-500-lables-pastel-blue"
      },
      {
        "id": "9",
        "label": "50 × 50 mm · Green",
        "price": 389,
        "image": "labels-colour-9",
        "amazon": "https://www.amazon.in/dp/B0F8LLS1GY",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-500-lables-pastel-green"
      },
      {
        "id": "10",
        "label": "50 × 50 mm · Yellow",
        "price": 389,
        "image": "labels-colour-10",
        "amazon": "https://www.amazon.in/dp/B0F8N5NMN1",
        "page": "seznik-waterproof-non-tearable-long-lasting-print-sticky-thermal-lables-label-roll-2-inch-adhesive-thermal-labels-for-label-printers-50mmx50mm-500-lables-yellow"
      }
    ]
  },
  {
    "id": "labels-multicolour",
    "name": "Multicolour labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Several colours on every roll",
    "points": [
      "50 × 30 mm",
      "450 self-adhesive labels",
      "For 2 inch mini printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "450 labels",
        "price": 427,
        "image": "labels-multicolour",
        "amazon": "https://www.amazon.in/dp/B0DZ1BN29P",
        "page": "seznik-multicolor-sticky-adhesive-thermal-labels-50-mm-width-by-30mm-width-compatible-with-all-model-2-inch-mini-thermal-printer-multicolor-50-30mm-450-labels"
      }
    ]
  },
  {
    "id": "labels-round",
    "name": "Round labels",
    "category": "labels",
    "fits": "2in",
    "tagline": "Seals, logos and jar tops",
    "points": [
      "50 mm across",
      "Waterproof and non-tearable",
      "500 self-adhesive labels"
    ],
    "options": [
      {
        "id": "1",
        "label": "500 labels",
        "price": 359,
        "image": "labels-round",
        "amazon": "https://www.amazon.in/dp/B0F6LSWF6F",
        "page": "seznik-waterproof-non-tearable-sticky-thermal-labels-round-shape-50mm-diameter-2-inch-self-adhesive-thermal-paper-for-mini-printer-waterproof-50mm-diameter-500-labels"
      }
    ]
  },
  {
    "id": "labels-jewellery",
    "name": "Jewellery tags",
    "category": "labels",
    "fits": "2in",
    "tagline": "Fold-over tags for rings and chains",
    "points": [
      "14.3 × 100 mm",
      "Waterproof and non-tearable",
      "For 2 to 4 inch printers"
    ],
    "options": [
      {
        "id": "1",
        "label": "750 labels",
        "price": 546,
        "image": "labels-jewellery",
        "amazon": "https://www.amazon.in/dp/B0FK2ZF5F8",
        "page": "seznik-jewellery-thermal-labels-14-3mm-x-100mm-waterproof-non-tearable-direct-thermal-150-labels-roll-for-2-to-4-inch-printers-white-for-jewellery-tagging-750-labels"
      }
    ]
  },
  {
    "id": "labels-cable",
    "name": "Cable tags",
    "category": "labels",
    "fits": "2in",
    "tagline": "Wrap around wires and cables",
    "points": [
      "Waterproof, oil and scratch resistant",
      "150 labels on a roll"
    ],
    "options": [
      {
        "id": "1",
        "label": "1 roll",
        "price": 141,
        "image": "labels-cable-1",
        "amazon": "https://www.amazon.in/dp/B0FVW97FJ7",
        "page": "seznik-cable-tag-thermal-labels-waterproof-non-tearable-oil-scratch-resistant-white-150-labels-roll-pack-of-1-roll-wire-electrical-labeling-stickers"
      },
      {
        "id": "2",
        "label": "5 rolls",
        "price": 617,
        "image": "labels-cable-2",
        "amazon": "https://www.amazon.in/dp/B0FL1GWPK1",
        "page": "seznik-cable-tag-thermal-labels-waterproof-non-tearable-oil-scratch-resistant-white-150-labels-roll-pack-of-5-rolls-wire-electrical-labeling-stickers-750-labels"
      }
    ]
  },
  {
    "id": "labels-shipping",
    "name": "4 × 6 shipping labels",
    "category": "labels",
    "fits": "4in",
    "tagline": "Courier and parcel labels",
    "points": [
      "100 × 150 mm",
      "800 labels, perforated",
      "Waterproof, oil and scratch resistant"
    ],
    "options": [
      {
        "id": "1",
        "label": "2 packs",
        "price": 664,
        "image": "labels-shipping",
        "amazon": "https://www.amazon.in/dp/B0GT9XMSLS",
        "page": "seznik-thermal-printer-4x6-inch-label-paper-100x150mm-800-labels-shipping-parcel-barcode-address-labels-waterproof-oil-scratch-resistant-label-roll-bpa-free-perforated-pack-of-2"
      }
    ]
  },
  {
    "id": "carry-case",
    "name": "Carry case",
    "category": "extras",
    "fits": "mini",
    "tagline": "For a mini printer, cables and paper",
    "points": [
      "Holds a mini printer and small accessories",
      "Printer not included"
    ],
    "options": [
      {
        "id": "1",
        "label": "Grey",
        "price": 599,
        "image": "carry-case",
        "amazon": "https://www.amazon.in/dp/B0DVZJJ6L5",
        "page": "seznik-portable-carrying-case-for-mini-printer-camera-receipt-printer-multi-purpose-travel-organizer-for-earphones-usb-drives-memory-cards-and-cables-bag-grey"
      }
    ]
  },
  {
    "id": "roll-holder",
    "name": "Label roll holder",
    "category": "extras",
    "fits": "4in",
    "tagline": "Keeps label rolls steady while printing",
    "points": [
      "Adjustable, anti-slip"
    ],
    "options": [
      {
        "id": "1",
        "label": "Black",
        "price": null,
        "image": "roll-holder",
        "amazon": "https://www.amazon.in/dp/B0GHF3KP7K",
        "page": null
      }
    ]
  }
];
