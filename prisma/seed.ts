import { prisma } from "../lib/data-broker-remover/db";

interface BrokerSeed {
  name: string;
  email?: string;
  webFormUrl?: string;
  searchDomain?: string; // people-search site domain, for the "check on Google" link
  region?: string;
  category?: string;
}

const brokers: BrokerSeed[] = [
  // === Original 61 brokers (email-based removal) ===
  { name: "Abalta", email: "privacy@abalta.com" },
  { name: "AdDefend", email: "privacy@addefend.com" },
  { name: "AdElement", email: "privacy@adelement.com" },
  { name: "Adsquare", email: "privacy@adsquare.com" },
  { name: "Arkeero", email: "privacy@arkeero.com" },
  { name: "BidSwitch", email: "privacy@bidswitch.com" },
  { name: "Bliss Point Media", email: "privacy@blisspointmedia.com" },
  { name: "Bookyourdata", email: "optout@bookyourdata.com" },
  { name: "Censia", email: "contact@censia.com" },
  { name: "Cint", email: "privacy@cint.com" },
  { name: "Comscore", email: "privacy@comscore.com" },
  { name: "Confiant", email: "privacy@confiant.com" },
  { name: "Connext Digital", email: "privacy@connextdigital.com" },
  { name: "Cybba", email: "privacy@cybba.com" },
  { name: "Dice", email: "privacy@dice.com" },
  { name: "Diligent", email: "privacy@diligent.com" },
  { name: "Entelo", email: "privacy@entelo.com" },
  { name: "EproDirect", email: "optout@eprodirect.com" },
  { name: "Ermes", email: "privacy@ermes.ai" },
  { name: "Exactag", email: "privacy@exactag.com" },
  { name: "Fetcher", email: "privacy@fetcher.ai" },
  { name: "Fifty", email: "privacy@fifty.io" },
  { name: "Findmypast", email: "privacy@findmypast.com" },
  { name: "FourLeafDatra", email: "privacy@fourleafdatra.com" },
  { name: "FullContact", email: "privacy@fullcontact.com" },
  { name: "GADSME", email: "privacy@gadsme.com" },
  { name: "GfK", email: "privacy@gfk.com" },
  { name: "Growbots", email: "privacy@growbots.com" },
  { name: "ID5", email: "privacy@id5.io" },
  { name: "IntentMacro", email: "privacy@intentmacro.com" },
  { name: "Intalytics", email: "privacy@intalytics.com" },
  { name: "Liveintent", email: "privacy@liveintent.com" },
  { name: "MaxMind", email: "privacy@maxmind.com" },
  { name: "MediaSoft", email: "privacy@mediasoft.com" },
  { name: "Milestone Marketing Solutions", email: "privacy@milestonemktg.com" },
  { name: "Optimal Fusion", email: "privacy@optimalfusion.com" },
  { name: "PacificEast", email: "privacy@pacificeast.com" },
  { name: "PitchBook", email: "privacy@pitchbook.com" },
  { name: "Pop Acta Media", email: "privacy@popactamedia.com" },
  { name: "PubMatric", email: "privacy@pubmatric.com" },
  { name: "PushHint", email: "privacy@pushhint.com" },
  { name: "RecruitBot", email: "privacy@recruitbot.com" },
  { name: "RocketReach", email: "privacy@rocketreach.co" },
  { name: "SalesIntel", email: "privacy@salesintel.io" },
  { name: "Shopalyst", email: "privacy@shopalyst.com" },
  { name: "Smart Traffik", email: "privacy@smarttraffik.com" },
  { name: "Smartology", email: "privacy@smartology.net" },
  { name: "Sonobi", email: "privacy@sonobi.com" },
  { name: "Spokeo", email: "privacy@spokeo.com", category: "people-search" },
  { name: "SwordFish", email: "privacy@swordfish.ai" },
  { name: "Sync.me", email: "privacy@sync.me" },
  { name: "Tech target", email: "privacy@techtarget.com" },
  { name: "True Influence", email: "privacy@trueinfluence.com" },
  { name: "UpLead", email: "privacy@uplead.com" },
  { name: "VenPath", email: "privacy@venpath.net" },
  { name: "VUUKLE", email: "support@vuukle.com" },
  { name: "W20", email: "privacy@w2ogroup.com" },
  { name: "Yansi", email: "privacy@yansi.com" },
  { name: "Cowen", email: "privacy@cowen.com", region: "US" },

  // === People Search Engines (US-focused, mostly web form opt-out) ===
  { name: "BeenVerified", searchDomain: "beenverified.com", webFormUrl: "https://www.beenverified.com/app/optout/search", region: "US", category: "people-search" },
  { name: "Whitepages", searchDomain: "whitepages.com", webFormUrl: "https://www.whitepages.com/suppression-requests", region: "US", category: "people-search" },
  { name: "Intelius", searchDomain: "intelius.com", webFormUrl: "https://suppression.peopleconnect.us/login", region: "US", category: "people-search" },
  { name: "TruePeopleSearch", searchDomain: "truepeoplesearch.com", webFormUrl: "https://www.truepeoplesearch.com/removal", region: "US", category: "people-search" },
  { name: "FastPeopleSearch", searchDomain: "fastpeoplesearch.com", webFormUrl: "https://www.fastpeoplesearch.com/removal", region: "US", category: "people-search" },
  { name: "ThatsThem", searchDomain: "thatsthem.com", webFormUrl: "https://thatsthem.com/optout", region: "US", category: "people-search" },
  { name: "Radaris", searchDomain: "radaris.com", webFormUrl: "https://radaris.com/control/privacy", region: "US", category: "people-search" },
  { name: "PeopleFinders", searchDomain: "peoplefinders.com", webFormUrl: "https://www.peoplefinders.com/opt-out", region: "US", category: "people-search" },
  { name: "PeopleLooker", searchDomain: "peoplelooker.com", webFormUrl: "https://www.peoplelooker.com/app/optout/search", region: "US", category: "people-search" },
  { name: "InstantCheckmate", searchDomain: "instantcheckmate.com", webFormUrl: "https://www.instantcheckmate.com/opt-out/", region: "US", category: "people-search" },
  { name: "CheckPeople", searchDomain: "checkpeople.com", webFormUrl: "https://www.checkpeople.com/opt-out", region: "US", category: "people-search" },
  { name: "USPhonebook", searchDomain: "usphonebook.com", webFormUrl: "https://www.usphonebook.com/opt-out", region: "US", category: "people-search" },
  { name: "ZabaSearch", searchDomain: "zabasearch.com", webFormUrl: "https://www.zabasearch.com/block_records/", region: "US", category: "people-search" },
  { name: "AnyWho", searchDomain: "anywho.com", webFormUrl: "https://www.anywho.com/help/privacy", region: "US", category: "people-search" },
  { name: "Addresses.com", searchDomain: "addresses.com", webFormUrl: "https://www.addresses.com/optout", region: "US", category: "people-search" },
  { name: "ClustrMaps", searchDomain: "clustrmaps.com", webFormUrl: "https://clustrmaps.com/bl/opt-out", region: "US", category: "people-search" },
  { name: "InfoTracer", searchDomain: "infotracer.com", webFormUrl: "https://infotracer.com/optout", region: "US", category: "people-search" },
  { name: "PeekYou", searchDomain: "peekyou.com", webFormUrl: "https://www.peekyou.com/about/contact/optout", region: "US", category: "people-search" },
  { name: "PublicDataUSA", searchDomain: "publicdatausa.com", webFormUrl: "https://www.publicdatausa.com/optout.php", region: "US", category: "people-search" },
  { name: "AdvancedBackgroundChecks", searchDomain: "advancedbackgroundchecks.com", webFormUrl: "https://www.advancedbackgroundchecks.com/opt-out", region: "US", category: "people-search" },

  // === Major Data Brokers (email-based) ===
  { name: "Acxiom", email: "consumeradvo@acxiom.com", category: "data-broker" },
  { name: "Epsilon", email: "privacy@epsilon.com", category: "data-broker" },
  { name: "Oracle Data Cloud", email: "privacy@oracle.com", category: "data-broker" },
  { name: "LexisNexis", email: "privacy.information.mgr@lexisnexis.com", category: "data-broker" },
  { name: "CoreLogic", email: "privacy@corelogic.com", category: "data-broker" },
  { name: "Verisk", email: "privacy@verisk.com", category: "data-broker" },
  { name: "TowerData", email: "privacy@towerdata.com", category: "data-broker" },
  { name: "Lotame", email: "privacy@lotame.com", category: "ad-tech" },
  { name: "LiveRamp", email: "privacy@liveramp.com", category: "data-broker" },
  { name: "Tapad", email: "privacy@tapad.com", category: "ad-tech" },
  { name: "Neustar", email: "privacy@team.neustar", category: "data-broker" },

  // === Marketing / Ad-Tech (email-based) ===
  { name: "Criteo", email: "privacy@criteo.com", category: "ad-tech" },
  { name: "ShareThis", email: "privacy@sharethis.com", category: "ad-tech" },
  { name: "The Trade Desk", email: "privacy@thetradedesk.com", category: "ad-tech" },

  // === Additional brokers with web form opt-outs ===
  { name: "Experian", webFormUrl: "https://www.experian.com/privacy/opting_out", category: "data-broker" },
  { name: "TransUnion", webFormUrl: "https://www.transunion.com/consumer-privacy", category: "data-broker" },
  { name: "Pipl", searchDomain: "pipl.com", webFormUrl: "https://pipl.com/personal-information-removal-request", category: "people-search" },

  // === More people-search sites (append only: ids follow list position) ===
  { name: "Spokeo", searchDomain: "spokeo.com", webFormUrl: "https://www.spokeo.com/optout", region: "US", category: "people-search" },
  { name: "Nuwber", searchDomain: "nuwber.com", webFormUrl: "https://nuwber.com/removal/link", region: "US", category: "people-search" },
  { name: "TruthFinder", searchDomain: "truthfinder.com", webFormUrl: "https://suppression.peopleconnect.us/login", region: "US", category: "people-search" },
  { name: "FamilyTreeNow", searchDomain: "familytreenow.com", webFormUrl: "https://www.familytreenow.com/optout", region: "US", category: "people-search" },
  { name: "SearchPeopleFree", searchDomain: "searchpeoplefree.com", webFormUrl: "https://www.searchpeoplefree.com/opt-out", region: "US", category: "people-search" },
  { name: "CyberBackgroundChecks", searchDomain: "cyberbackgroundchecks.com", webFormUrl: "https://www.cyberbackgroundchecks.com/removal", region: "US", category: "people-search" },
];

async function main() {
  // WAL lets the web app and the scan worker read and write the database at the
  // same time with far fewer "database is busy" conflicts. The setting is stored
  // in the database file, so this only has to run once (it runs at every start).
  await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL");

  console.log("Seeding database with broker data...");

  for (const broker of brokers) {
    await prisma.broker.upsert({
      where: { id: brokers.indexOf(broker) + 1 },
      update: {
        name: broker.name,
        email: broker.email || null,
        webFormUrl: broker.webFormUrl || null,
        searchDomain: broker.searchDomain || null,
        region: broker.region || "ALL",
        category: broker.category || "data-broker",
        active: true,
      },
      create: {
        name: broker.name,
        email: broker.email || null,
        webFormUrl: broker.webFormUrl || null,
        searchDomain: broker.searchDomain || null,
        region: broker.region || "ALL",
        category: broker.category || "data-broker",
        active: true,
      },
    });
  }

  console.log(`Seeded ${brokers.length} brokers.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
