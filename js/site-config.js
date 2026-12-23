/* Annapurna website settings: the one place to change phone numbers and shop photos.
   number: country code + number, digits only (used for WhatsApp and tap-to-call links)
   display: how the number is written on the page
   (the second number shows on its own, just below the WhatsApp number) */
window.SITE = {
  description: "Wholesale rice, dal, oil, spices and kitchen supplies for hotels, restaurants, cafes and institutions in Guwahati, delivered within 24 hours.",
  phones: {
    whatsapp: { number: "916002209529", display: "+91 60022 09529", },
    call:     { number: "919864136148", display: "+91 98641 36148" }
  },
  // GST and FSSAI numbers: type them between the quotes, e.g. gstin: "18ABCDE1234F1Z5".
  // While both are empty, the line in the footer and under "Trusted by" stays hidden.
  registration: { gstin: "", fssai: "" },
  // Where buyers' uploaded item lists are saved (this key is the public one, safe on the website)
  supabase: { url: "https://niautbvpfwtkvvrnfrhh.supabase.co", key: "sb_publishable_yq1Fb_btlqIuXKvZ2flo1w_8trM6_KF" },
  shops: [
    { name: "Uma Devi Enterprise", street: "Shop No. 2, Boruah Market", area: "Fancy Bazar",
      map: "https://www.google.com/maps/search/?api=1&query=Boruah%20Market%20Fancy%20Bazar%20Guwahati",
      photo: "" },  // e.g. "images/shops/fancy-bazar.jpg"
    { name: "Annapurna Bhandar", street: "Near Hatigaon Police Station", area: "Hatigaon",
      map: "https://www.google.com/maps/search/?api=1&query=Hatigaon%20Police%20Station%20Guwahati",
      photo: "" }   // e.g. "images/shops/hatigaon.jpg"
  ]
};
