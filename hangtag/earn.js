// How Hangtag earns money. Put your own IDs between the quotes.
// When someone buys through a store link, that store pays you a share. The shopper pays the same price.
// While an ID is empty its links stay plain. Once any ID is set, the page tells shoppers about it by itself.
// Keep that message: US rules and the stores' own terms require it.
const EARN = {
  amazonTag: "",     // Amazon Associates tracking ID, like yourname-20
  ebayCampaign: "",  // eBay Partner Network campaign ID, a 10-digit number
  skimlinksId: "",   // Skimlinks site ID, like 123456X7891011. Covers the other stores it works with
};

// Sponsor spot: one small card, marked Sponsored, under the list of stores. While this list is empty, nothing shows.
// Use a brand that pays you directly, or an offer link from an affiliate network such as Awin or Rakuten.
// It has no pop-ups, motion or tracking, it stays out of the price ranking, and shoppers can hide it for 30 days.
// "words" shows a sponsor only on searches with one of those words. Leave it out to show on any search.
// To add one, copy the example, remove the slashes and change the text. Keep the line under 90 characters.
const SPONSORS = [
  // { brand: "Brand name", line: "What they offer, in one sentence.", url: "https://example.com", words: ["coat", "jacket"] },
];
