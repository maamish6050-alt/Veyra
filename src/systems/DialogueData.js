// Rich Dialogue & Trade Lines for all 8 Greenhollow Turnaround NPCs
export const NPC_DIALOGUES = {
  blacksmith: {
    name: 'Torin Ironbrook',
    role: 'Master Blacksmith',
    greeting:
      'Step up to Ironbrook Forge, traveler. My home and anvil stand right here on the east lane. Bring me a glowing Aether Crystal from Twin Falls or the Crystal Cavern, and I will temper your blade.',
    options: [
      {
        label: 'Where can I find Aether Crystals?',
        reply:
          'Head far north toward Twin Falls Gorge, or follow the eastern road into the Crystal Cavern. You will see cyan seams glowing right out of the cliff rock.',
        action: 'accept_forge_quest'
      },
      {
        label: 'Any tips for fighting the Ruins Warden?',
        reply:
          'Khar’Veth’s stone fists hit hard. Sprint sideways to dodge, keep healed with Lyra’s tonics, and strike fast with a tempered blade.',
        action: null
      }
    ]
  },
  merchant: {
    name: 'Gareth Oakridge',
    role: 'Village Merchant',
    greeting:
      'Fine goods from across the valley! My trading house is right off the east side of the square. Care to trade coins or Aether Crystals?',
    options: [
      {
        label: 'Sell 1 Aether Crystal (+35 Gold)',
        reply: 'Remarkable clarity! Here are thirty-five shining coins.',
        action: 'sell_crystal'
      },
      {
        label: 'Buy Trail Bread (8 Gold)',
        reply: 'Freshly packed for the long roads across Veyra.',
        action: 'buy_bread'
      },
      {
        label: 'Where do the roads lead?',
        reply:
          'North crosses the valley past Lake Silvermere to Twin Falls. East climbs to the Crystal Cavern and Sunspire Plateau. Southeast winds straight to the Sunken Ruins.',
        action: null
      }
    ]
  },
  healer: {
    name: 'Lyra Mossleaf',
    role: 'Healer & Apothecary',
    greeting:
      'Blessings of the valley upon you. Welcome to Mossleaf Apothecary—I brew green moss tonics and tend wounded travelers inside my cottage.',
    options: [
      {
        label: 'Buy Mossleaf Tonic (12 Gold)',
        reply: 'Drink this when your strength runs low. It mends deep wounds swiftly.',
        action: 'buy_tonic'
      },
      {
        label: 'Can you mend my wounds now?',
        reply: 'Hold still a moment… let the soothing herb salve take effect.',
        action: 'heal_now'
      }
    ]
  },
  guard: {
    name: 'Captain Aldric',
    role: 'Greenhollow Watchman',
    greeting:
      'Stay alert beyond the bridges, traveler. My barracks watch the southern crossing. Sylvan Thornbacks prowl Elderwood, and Craghorn Rams roam Frostbite Ridge.',
    options: [
      {
        label: 'Is Greenhollow safe tonight?',
        reply:
          'With the river bridges clear and lanterns lit along the square, our town stays secure. Do not underestimate the Sunken Ruins to the southeast, though.',
        action: null
      },
      {
        label: 'Do you have a map tip?',
        reply:
          'Open your world map with M—once you discover a region, you can fast-travel right back to its landmark marker!',
        action: null
      }
    ]
  },
  farmer: {
    name: 'Bram Goldenacre',
    role: 'Farmer',
    greeting:
      'Good soil and valley water keep Golden Acre green! My thatched farmhouse sits right beside the wheat fields out east.',
    options: [
      {
        label: 'Buy Valley Berries (6 Gold)',
        reply: 'Sweet, crisp, and great for restoring stamina on mountain climbs.',
        action: 'buy_berry'
      },
      {
        label: 'Seen any strange creatures?',
        reply:
          'Harmless Mossdeer wander the Whispering Meadows west of the river, and hunters swear a glowing Wispstag visits Lake Silvermere at twilight.',
        action: null
      }
    ]
  },
  tavern_keeper: {
    name: 'Mira Hearthkeep',
    role: 'Tavern & Innkeeper',
    greeting:
      'Warm hearth, soft beds upstairs, and hot stew inside the Hearth & Flagon! Step inside anytime to rest your weary boots.',
    options: [
      {
        label: 'Spare a loaf of bread?',
        reply: 'Of course, traveler—on the house for anyone guarding our valley!',
        action: 'gift_bread'
      },
      {
        label: 'How do I rest until morning?',
        reply: 'Open my tavern door, step up to the bar counter, and press E to rest warmly by the fire.',
        action: null
      }
    ]
  },
  elder: {
    name: 'Elder Rowan',
    role: 'Village Elder',
    greeting:
      'Welcome to Greenhollow, wayfarer. Across our vast valley lie three ancient cyan monoliths of Aethelgard. Awaken them before the ruins consume the realm.',
    options: [
      {
        label: 'Where stand the three monoliths?',
        reply:
          'One overlooks Twin Falls Gorge far to the north. The second rests deep within the eastern Crystal Cavern. The third crowns the altar of the Sunken Ruins.',
        action: 'accept_main_quest'
      },
      {
        label: 'Where is your cottage?',
        reply:
          'My study cottage stands just northeast of the Bell Tower plaza, beside Gareth’s trading house.',
        action: null
      }
    ]
  },
  cook: {
    name: 'Hannah Hearthside',
    role: 'Baker & Cook',
    greeting:
      'Fresh loaves just came out of my brick oven! You can smell my bakery cottage down the south lane. Care for a warm snack for the road?',
    options: [
      {
        label: 'Buy Fresh Trail Bread (8 Gold)',
        reply: 'Wrapped warm in clean linen—safe travels out past the ridges!',
        action: 'buy_bread'
      },
      {
        label: 'Try a fresh stew sample (Free)',
        reply: 'There you go—hot valley stew restores your warmth and energy!',
        action: 'gift_stew'
      }
    ]
  },
  townsfolk_miller: {
    name: 'Owen Millwright',
    role: 'Greenhollow Villager',
    greeting: 'Fine weather across the timber bridges today! The river wheel turns smooth and steady.',
    options: [
      { label: 'How is life in Greenhollow?', reply: 'Peaceful by the water—and with new neighbors settling near Cedar and Brookside, the square is livelier than ever!', action: null }
    ]
  },
  townsfolk_weaver: {
    name: 'Elena Mossbrook',
    role: 'Village Weaver',
    greeting: 'I trade warm wool near the fountain stalls. Drop by the timber cottages up north anytime!',
    options: [
      { label: 'Heard any rumors from travelers?', reply: 'They say the cyan runes glow brightest around Twin Falls and the eastern Crystal Cavern.', action: null }
    ]
  },
  scholar_astra: {
    name: 'Astra Starweaver',
    role: 'Royal Astronomer',
    greeting: 'Welcome to Starwatch Sage Tower! From my turret windows I track the drifting storm clouds—and the strange Aether monsters prowling near our outskirts.',
    options: [
      { label: 'What monsters circle Greenhollow?', reply: 'Emberfang Wyverns, Rotbloom Sporefiends, and Ironclad Scorpions have crept right outside our valley roads. Watch for glowing AoE rings on the ground and dodge!', action: null },
      { label: 'How do Solar Sentinels fight?', reply: 'They charge a golden nova beneath your feet before blasting upward. A charged bow shot from range brings them down safely!', action: null }
    ]
  },
  tailor_cedric: {
    name: 'Cedric Goldthread',
    role: 'Master Tailor',
    greeting: 'Step into Amberleaf Tailor Loft! Fine cloaks, reinforced stitching, and sturdy leather straps—every ranger needs good gear against monster flames.',
    options: [
      { label: 'Buy Trail Bread (8 Gold)', reply: 'A warm loaf tucked into your satchel for the long watch!', action: 'buy_bread' },
      { label: 'Like my new villa roof?', reply: 'Deep burgundy slate keeps the heavy rain right out—and the twin chimneys keep both hearths roaring.', action: null }
    ]
  },
  weaver_tamsin: {
    name: 'Tamsin Silkloom',
    role: 'Silk Weaver',
    greeting: 'Warm greetings from Suncrest Weaver Villa! My terracotta gables stand right off the east road toward Golden Acre Farms.',
    options: [
      { label: 'Buy Valley Berries (6 Gold)', reply: 'Picked fresh near the mill brook this morning!', action: 'buy_berry' },
      { label: 'Stay safe from the creatures!', reply: 'I heard a Magma Golem rumbling just beyond the farms—keep your sword and bow ready!', action: null }
    ]
  },
  bard_dorian: {
    name: 'Dorian Luteheart',
    role: 'Wandering Bard',
    greeting: 'Ah, a brave soul crossing the river bridge! My round-turret Bard Manor stands out past the stables, right beside the whispering meadows.',
    options: [
      { label: 'Any ballad of the valley?', reply: '“Steel and bowstring, fire and rune, beneath Greenhollow’s silver moon!” Watch out for the Tempest Shaman past the south mill!', action: null },
      { label: 'Share a warm tonic? (12 Gold)', reply: 'A bright toast to your courage—may your arrows fly true!', action: 'buy_tonic' }
    ]
  },
  royal_resident: {
    name: 'Highspire Citizen',
    role: 'Royal District Resident',
    greeting: 'Welcome to the Highspire District surrounding the citadel! The view of Greenhollow and the snow peaks from these balconies is unmatched.',
    options: [
      { label: 'How do you like living by the castle?', reply: 'Safe behind the stone watchtowers—though monsters gather beyond the outer orchard roads after dusk.', action: null }
    ]
  },
  royal_guard_dlg: {
    name: 'Ser Veylan',
    role: 'Citadel Honor Guard',
    greeting: 'Halt in peace, ranger. Highspire Citadel stands open to friends of Greenhollow. Step through the great oak doors to rest inside the throne hall.',
    options: [
      { label: 'Any threats nearby?', reply: 'Keep a charged bow ready for Emberfang Wyverns circling the ridges, and watch for glowing rings on the ground!', action: null }
    ]
  },
  armorer_varek: {
    name: 'Varek Steelhand',
    role: 'Master Armorer — Weapons Shop',
    greeting: 'Step inside Ironvale Armory, ranger! I stock fine longswords, crimson greatswords, katanas, royal halberds, stormlight tridents, warbows, and steel crossbows. Ready to gear up?',
    options: [
      { label: 'Open Weapons Shop', reply: 'Take your time—every blade and bolt is forged to survive Veyra’s worst monsters.', action: 'open_weapon_shop' },
      { label: 'Tips on picking a weapon?', reply: 'Spears give huge safe reach against AoE monsters. Crossbows fire fast flat bolts without drawing. Press [X] for melee and [Z] for ranged!', action: null }
    ]
  }
};
