# Photo slots

The site shows drawings until you add real photos. Add a photo, then point to it in one line.

## Catalog tiles (one photo per category)
Put photos in `images/catalog/`, then type the path in `js/catalog.js` next to that category's `photo:`.
The suggested file name is already written beside each category, for example:

    photo: 'images/catalog/rice-and-grains.jpg',

- Shape: landscape, about 800 x 640 pixels (5 by 4).
- Size: under 150 KB each (JPG or WebP), so the page stays fast on phones.
- Best: the product on a plain light background, well lit, no text on the photo.

## Shop photos
Put photos in `images/shops/`, then type the path in `js/site-config.js` next to that shop's `photo:`:

    photo: "images/shops/fancy-bazar.jpg"

- Shape: landscape, about 1000 x 560 pixels. Under 200 KB.
- A clear daytime photo of the shop front with the name board visible.

If a photo file is missing or its name is typed wrong, the drawing shows instead, so nothing breaks.

## Sharing picture
`images/og-image.png` is what shows when someone shares the link on WhatsApp. Keep the size 1200 x 630.
