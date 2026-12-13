(function () {
  "use strict";
  const api = window.SubwayBuilderAPI;
  const TAG = "[Chile Trains]";

  if (!api || !api.trains) {
    console.error(TAG, "SubwayBuilderAPI.trains not found");
    return;
  }

  const kmh = (v) => v / 3.6; // km/h -> m/s

  // The game needs a few metres of slack beyond cars x carLength before a platform
  // may hold that many cars (RULES.STATION_LENGTH_BUFFER). The track platform
  // lengths below already include it; this constant is only used by checkFit().
  const STATION_MARGIN = 4;

  // Used only if a built-in base type is missing.
  const FALLBACK = {
    description: "",
    stats: {
      maxSpeed: 25,
      maxSpeedLocalStation: 12,
      maxAcceleration: 1.2,
      maxDeceleration: 1.3,
      maxLateralAcceleration: 0.9,
      maxSlopePercentage: 6,
      crossoverSpeed: 6.7,
      stopTimeSeconds: 20,
      turnaroundTimeSeconds: 90,
      minTurnRadius: 25,
      minStationTurnRadius: 100,
      parallelTrackSpacing: 3.0,
      trackClearance: 0.75,
      minCars: 1,
      maxCars: 4,
      carsPerCarSet: 1,
      capacityPerCar: 80,
      carLength: 20,
      trainWidth: 2.65,
      minStationLength: 20,
      maxStationLength: 80,
      carCost: 1_500_000,
      baseTrackCost: 20_000,
      baseStationCost: 15_000_000,
      trainOperationalCostPerHour: 200,
      carOperationalCostPerHour: 30,
      trackMaintenanceCostPerMeter: 150,
      stationMaintenanceCostPerYear: 40_000,
      tphLimit: 50,
    },
    appearance: { color: "#10b981" },
    portalCost: 4_000_000,
    rampCost: 2_000_000,
    maxOverpassSpan: 80,
  };

  function cloneBase(...ids) {
    for (const id of ids) {
      const t = api.trains.getTrainType(id);
      if (t) return JSON.parse(JSON.stringify(t));
    }
    return JSON.parse(JSON.stringify(FALLBACK));
  }

  // ---------------------------------------------------------------------------
  // IDs
  // ---------------------------------------------------------------------------
  const ID = {
    nsTrack: "cl-santiago-ns-track",
    asTrack: "cl-santiago-as-track",
    mlElec: "cl-mainline-electrified",
    mlNon: "cl-mainline-non-electrified",
    ns74: "cl-ns-74",
    ns93: "cl-ns-93",
    ns2007: "cl-ns-2007",
    ns2016: "cl-ns-2016",
    as2002: "cl-as-2002",
    as2014: "cl-as-2014",
    as2022: "cl-as-2022",
    sfe100: "cl-sfe-100",
    sfe200: "cl-sfe-200",
    sfd300: "cl-sfd-300",
    sfe400: "cl-sfe-400",
    xtModular: "cl-xtrapolis-modular",
    xt100: "cl-xtrapolis-100",
  };

  const DNU = "DO NOT USE AS TRAIN, ONLY AS A TRACK. ";

  // ---------------------------------------------------------------------------
  // TRACK TYPES (shown in the construction picker; trains reference them)
  //
  // Cost basis (estimates derived from public project figures):
  //  - Santiago Metro Line 7: US$2,528M for 26 km / 19 stations, almost all in
  //    tunnel (~US$65-70M per km of tunnel). The game's standard tunnel multiplier
  //    is 2.0, so base track cost = $35,000/m and a ~$20M base station.
  //  - EFE Alameda-Melipilla: >US$1,900M for 61 km double track / 11 stations and
  //    Santiago-Batuco: US$470-623M for 27 km, mostly at grade (x0.35). That gives
  //    ~$45,000/m (electrified) and ~$33,000/m (non-electrified) base track cost.
  //  - Electrification (catenary) is modelled as the ~$12,000/m difference.
  // Track spacing (edge to edge, centre-to-centre = value + 1.435 m) is an
  // engineering estimate: no published figure was found.
  // ---------------------------------------------------------------------------
  const TRACKS = [
    {
      id: ID.nsTrack,
      base: ["heavy-metro"],
      name: "Santiago NS Tracks",
      description:
        DNU +
        "Santiago Metro rubber-tired track (guide bars, steel rails alongside rolling paths). Used by Lines 1, 2 and 5. 140 m platforms, 80 km/h, no grade crossings.",
      color: "#e11d48",
      stats: {
        maxSpeed: kmh(80),
        maxSpeedLocalStation: kmh(60),
        minStationLength: 139,
        maxStationLength: 140,
        parallelTrackSpacing: 2.8,
        trackClearance: 0.7,
        minTurnRadius: 150,
        minStationTurnRadius: 250,
        maxSlopePercentage: 4,
        maxLateralAcceleration: 1.0,
        crossoverSpeed: 8.3,
        tphLimit: 40,
        baseTrackCost: 35_000,
        baseStationCost: 20_000_000,
        trackMaintenanceCostPerMeter: 260,
        stationMaintenanceCostPerYear: 55_000,
        carLength: 15,
        trainWidth: 2.5,
        maxCars: 9,
      },
    },
    {
      id: ID.asTrack,
      base: ["heavy-metro"],
      name: "Santiago AS Tracks",
      description:
        DNU +
        "Santiago Metro steel-wheeled track. Used by Lines 3, 4, 4A, 6. 100 km/h, no grade crossings.",
      color: "#2563eb",
      stats: {
        maxSpeed: kmh(100),
        maxSpeedLocalStation: kmh(60),
        minStationLength: 120,
        maxStationLength: 140,
        parallelTrackSpacing: 2.6,
        trackClearance: 0.7,
        minTurnRadius: 150,
        minStationTurnRadius: 250,
        maxSlopePercentage: 4,
        maxLateralAcceleration: 1.0,
        crossoverSpeed: 8.3,
        tphLimit: 40,
        baseTrackCost: 35_000,
        baseStationCost: 20_000_000,
        trackMaintenanceCostPerMeter: 260,
        stationMaintenanceCostPerYear: 55_000,
        carLength: 20,
        trainWidth: 2.9,
        maxCars: 6,
      },
    },
    {
      id: ID.mlElec,
      base: ["commuter-rail"],
      name: "Mainline Tracks (Electrified)",
      description:
        DNU +
        "Chilean 1676 mm mainline with 3 kV DC overhead catenary. Used by EFE suburban and regional services (Rancagua Express, Biotren, Valparaiso). 160 km/h, grade crossings allowed. More expensive to build and maintain than non-electrified track.",
      color: "#f59e0b",
      catenary: true,
      gradeCrossing: true,
      stats: {
        maxSpeed: kmh(160),
        maxSpeedLocalStation: kmh(80),
        minStationLength: 60,
        maxStationLength: 200,
        parallelTrackSpacing: 2.65,
        trackClearance: 0.9,
        minTurnRadius: 90,
        minStationTurnRadius: 250,
        maxSlopePercentage: 2.5,
        maxLateralAcceleration: 0.9,
        crossoverSpeed: 11,
        tphLimit: 30,
        baseTrackCost: 45_000,
        baseStationCost: 25_000_000,
        trackMaintenanceCostPerMeter: 340,
        stationMaintenanceCostPerYear: 65_000,
        carLength: 25,
        trainWidth: 3.0,
        maxCars: 8,
      },
    },
    {
      id: ID.mlNon,
      base: ["commuter-rail-diesel", "commuter-rail"],
      name: "Mainline Tracks (Non-electrified)",
      description:
        DNU +
        "Chilean 1676 mm mainline without overhead wire, for diesel regional services such as Tren Araucania. 160 km/h, grade crossings allowed. Cheaper to build and maintain than electrified track, and it can be upgraded to Mainline Tracks (Electrified) with the electrify tool.",
      color: "#a16207",
      catenary: false,
      gradeCrossing: true,
      conversions: [
        { to: ID.mlElec, costPerMeter: 3_000, stationCost: 1_500_000 },
      ],
      stats: {
        maxSpeed: kmh(160),
        maxSpeedLocalStation: kmh(80),
        minStationLength: 60,
        maxStationLength: 200,
        parallelTrackSpacing: 2.65,
        trackClearance: 0.9,
        minTurnRadius: 90,
        minStationTurnRadius: 250,
        maxSlopePercentage: 2.5,
        maxLateralAcceleration: 0.9,
        crossoverSpeed: 11,
        tphLimit: 30,
        baseTrackCost: 33_000,
        baseStationCost: 22_000_000,
        trackMaintenanceCostPerMeter: 230,
        stationMaintenanceCostPerYear: 55_000,
        carLength: 25,
        trainWidth: 3.0,
        maxCars: 8,
      },
    },
  ];

  const trackById = (id) => TRACKS.find((t) => t.id === id);

  function buildTrack(def) {
    const base = cloneBase(...def.base);
    const stats = {
      ...base.stats,
      operationalCostsByTrackType: undefined,
      minCars: 1,
      carsPerCarSet: 1,
      capacityPerCar: 1,
      carCost: 1_000_000_000, // safety net in case an older game build ignores invisible
      ...def.stats,
    };
    const rec = {
      ...base,
      id: def.id,
      name: def.name,
      description: def.description,
      stats,
      compatibleTrackTypes: [def.id],
      compatibleStationTrackTypes: undefined,
      appearance: {
        ...(base.appearance || {}),
        color: def.color,
        catenary: !!def.catenary,
      },
      allowAtGradeRoadCrossing: false,
      allowGradeCrossing: !!def.gradeCrossing,
      trackConversions: def.conversions || undefined,
      // Game 1.8+: hide this type from the train pickers (buy trains, route type
      // selectors) but keep it in the construction track picker.
      invisible: "train",
    };
    delete rec.canCrossRoads;
    if (def.gradeCrossing) {
      rec.gradeCrossingBaseCost = base.gradeCrossingBaseCost || 400_000;
      rec.gradeCrossingMaintenancePerDay =
        base.gradeCrossingMaintenancePerDay || 6_000;
    }
    return rec;
  }

  // ---------------------------------------------------------------------------
  // TRAIN TYPES
  // Every train type is also a track type of the same id (API rule). To keep that
  // harmless, each train copies the geometry and cost of its base track.
  // ---------------------------------------------------------------------------
  const TRACK_FIELDS = [
    "maxLateralAcceleration",
    "maxSlopePercentage",
    "minTurnRadius",
    "minStationTurnRadius",
    "parallelTrackSpacing",
    "trackClearance",
    "crossoverSpeed",
    "baseTrackCost",
    "baseStationCost",
    "trackMaintenanceCostPerMeter",
    "stationMaintenanceCostPerYear",
    "minStationLength",
    "maxStationLength",
    "tphLimit",
  ];

  function buildTrain(def) {
    const primary = trackById(def.tracks[0]);
    const base = cloneBase(...def.base);
    const inherited = {};
    for (const k of TRACK_FIELDS) inherited[k] = primary.stats[k];

    const stats = {
      ...base.stats,
      operationalCostsByTrackType: undefined,
      ...inherited,
      ...def.stats,
    };
    const rec = {
      ...base,
      id: def.id,
      name: def.name,
      description: def.description,
      stats,
      compatibleTrackTypes: [def.id, ...def.tracks],
      compatibleStationTrackTypes: undefined,
      appearance: {
        ...(base.appearance || {}),
        color: def.color,
        roofStyle: def.roofStyle || "rounded",
        catenary: !!def.catenary,
      },
      allowAtGradeRoadCrossing: false,
      allowGradeCrossing: !!primary.gradeCrossing,
      trackConversions: undefined,
      // Game 1.8+: hide this type's own track from the construction track picker
      // (and track types key) but keep it in the train pickers.
      invisible: "track",
    };
    delete rec.canCrossRoads;
    if (primary.gradeCrossing) {
      rec.gradeCrossingBaseCost = base.gradeCrossingBaseCost || 400_000;
      rec.gradeCrossingMaintenancePerDay =
        base.gradeCrossingMaintenancePerDay || 6_000;
    }
    return rec;
  }

  // Shared stat blocks
  const METRO = {
    maxSpeedLocalStation: kmh(60),
    stopTimeSeconds: 25,
    turnaroundTimeSeconds: 90,
    trackClearance: 0.7,
  };
  const EFE = {
    maxSpeedLocalStation: kmh(80),
    stopTimeSeconds: 30,
    turnaroundTimeSeconds: 180,
  };

  const TRAINS = [
    // ============================ Santiago Metro – rubber tired ============================
    {
      id: ID.ns74,
      base: ["heavy-metro"],
      tracks: [ID.nsTrack],
      name: "NS-74",
      description:
        "Alstom first-generation rubber-tired stock (1975), still seen on Line 5. 5 or 7 car sets (82.9 m / 116.3 m). Only compatible with the Santiago Metro rubber-tired track (Santiago NS Tracks).",
      color: "#fb7185",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.1,
        maxDeceleration: 1.2,
        minCars: 5,
        maxCars: 7,
        carsPerCarSet: 2,
        defaultCars: 5,
        carLength: 16.58,
        trainWidth: 2.6,
        capacityPerCar: 170,
        doorsPerCarPerSide: 4,
        carCost: 2_200_000,
        tphLimit: 40,
      },
    },
    {
      id: ID.ns93,
      base: ["heavy-metro"],
      tracks: [ID.nsTrack],
      name: "NS-93",
      description:
        "GEC Alsthom stock derived from the Paris MP 89, used on Lines 1 and 5. 6, 7 or 8 car sets (90.3 m / 105.2 m / 120.0 m). Only compatible with the Santiago Metro rubber-tired track (Santiago NS Tracks).",
      color: "#e11d48",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.25,
        maxDeceleration: 1.2,
        minCars: 6,
        maxCars: 8,
        carsPerCarSet: 1,
        defaultCars: 6,
        carLength: 15.04,
        trainWidth: 2.5,
        capacityPerCar: 183,
        doorsPerCarPerSide: 3,
        carCost: 2_400_000,
        tphLimit: 40,
      },
    },
    {
      id: ID.ns2007,
      base: ["heavy-metro"],
      tracks: [ID.nsTrack],
      name: "NS-2007",
      description:
        "Alstom NS04-family rubber-tired stock. Nine-car sets only (135.7 m). Only compatible with the Santiago Metro rubber-tired track (Santiago NS Tracks).",
      color: "#be123c",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.25,
        maxDeceleration: 1.2,
        minCars: 9,
        maxCars: 9,
        carsPerCarSet: 9,
        defaultCars: 9,
        carLength: 15.0756,
        trainWidth: 2.6,
        capacityPerCar: 190,
        doorsPerCarPerSide: 3,
        carCost: 2_600_000,
        tphLimit: 40,
      },
    },
    {
      id: ID.ns2016,
      base: ["heavy-metro"],
      tracks: [ID.nsTrack],
      name: "NS-2016",
      description:
        "Alstom Metropolis rubber-tired stock built in Chile to replace the NS-74. Seven-car sets only (121.8 m). Only compatible with the Santiago Metro rubber-tired track (Santiago NS Tracks).",
      color: "#9f1239",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.3,
        maxDeceleration: 1.2,
        minCars: 7,
        maxCars: 7,
        carsPerCarSet: 7,
        defaultCars: 7,
        carLength: 17.4,
        trainWidth: 2.6,
        capacityPerCar: 185,
        doorsPerCarPerSide: 3,
        carCost: 2_800_000,
        tphLimit: 40,
      },
    },

    // ============================ Santiago Metro – steel tired ============================
    {
      id: ID.as2002,
      base: ["heavy-metro"],
      tracks: [ID.asTrack],
      name: "AS-2002",
      description:
        "Alstom Metropolis stainless-steel stock in 3-car units, used on Lines 4 and 4A. Runs as one 3-car unit or two coupled (6 cars). Only compatible with the Santiago Metro steel-wheeled track (Santiago AS Tracks).",
      color: "#3b82f6",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(100),
        maxAcceleration: 1.1,
        maxDeceleration: 1.2,
        minCars: 3,
        maxCars: 6,
        carsPerCarSet: 3,
        defaultCars: 3,
        carLength: 22.4167,
        trainWidth: 2.9,
        capacityPerCar: 230,
        doorsPerCarPerSide: 4,
        carCost: 2_800_000,
        tphLimit: 40,
      },
    },
    {
      id: ID.as2014,
      base: ["heavy-metro"],
      tracks: [ID.asTrack],
      name: "AS-2014",
      description:
        "Driverless steel-wheeled trains used on Lines 3 and 6. Five-car sets only (120 m). Only compatible with the Santiago Metro steel-wheeled track (Santiago AS Tracks).",
      color: "#2563eb",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.2,
        maxDeceleration: 1.2,
        minCars: 5,
        maxCars: 5,
        carsPerCarSet: 5,
        defaultCars: 5,
        carLength: 24,
        trainWidth: 2.9,
        capacityPerCar: 260,
        doorsPerCarPerSide: 4,
        carCost: 3_200_000,
        tphLimit: 40,
      },
    },
    {
      id: ID.as2022,
      base: ["heavy-metro"],
      tracks: [ID.asTrack],
      name: "AS-2022",
      description:
        "Alstom Metropolis driverless trains for the future Line 7, 2.9 m wide with four doors per car side. Five-car sets only (102 m, 1,247 passengers). Only compatible with the Santiago Metro steel-wheeled track (Santiago AS Tracks).",
      color: "#1d4ed8",
      roofStyle: "boxy",
      stats: {
        ...METRO,
        maxSpeed: kmh(80),
        maxAcceleration: 1.2,
        maxDeceleration: 1.2,
        minCars: 5,
        maxCars: 5,
        carsPerCarSet: 5,
        defaultCars: 5,
        carLength: 20.4,
        trainWidth: 2.9,
        capacityPerCar: 249,
        doorsPerCarPerSide: 4,
        carCost: 3_400_000,
        tphLimit: 40,
      },
    },

    // ============================ EFE – mainline ============================
    {
      id: ID.sfe100,
      base: ["commuter-rail"],
      tracks: [ID.mlElec],
      name: "SFE-100",
      catenary: true,
      description:
        "Electric (3 kV DC) CRRC Sifang EMU in 3-car sets (75.9 m), runs as 3 cars or 6 coupled. Biotren (Concepcion). Requires Mainline Tracks (Electrified).",
      color: "#ef4444",
      stats: {
        ...EFE,
        maxSpeed: kmh(120),
        maxAcceleration: 0.9,
        maxDeceleration: 1.0,
        minCars: 3,
        maxCars: 6,
        carsPerCarSet: 3,
        defaultCars: 3,
        carLength: 25.29,
        trainWidth: 3.0,
        capacityPerCar: 260,
        doorsPerCarPerSide: 2,
        carCost: 2_400_000,
      },
    },
    {
      id: ID.sfe200,
      base: ["commuter-rail"],
      tracks: [ID.mlElec],
      name: "SFE-200",
      catenary: true,
      description:
        "Electric (3 kV DC) CRRC Sifang EMU in 3-car sets (75.9 m), runs as 3 cars or 6 coupled. Tren Laja-Talcahuano. The only SFE series with toilets onboard. Requires Mainline Tracks (Electrified).",
      color: "#f97316",
      stats: {
        ...EFE,
        maxSpeed: kmh(120),
        maxAcceleration: 0.9,
        maxDeceleration: 1.0,
        minCars: 3,
        maxCars: 6,
        carsPerCarSet: 3,
        defaultCars: 3,
        carLength: 25.29,
        trainWidth: 3.0,
        capacityPerCar: 239,
        doorsPerCarPerSide: 2,
        carCost: 2_500_000,
      },
    },
    {
      id: ID.sfd300,
      base: ["commuter-rail-diesel", "commuter-rail"],
      tracks: [ID.mlNon, ID.mlElec],
      name: "SFD-300",
      description:
        "Diesel DMU by CRRC Sifang, 2-car sets with a toilet, runs as 2 cars or 4 coupled. Tren Araucania (Victoria-Temuco-Pitrufquen). Runs on electrified and non-electrified mainline tracks.",
      color: "#a16207",
      stats: {
        ...EFE,
        maxSpeed: kmh(120),
        maxAcceleration: 0.85,
        maxDeceleration: 1.0,
        minCars: 2,
        maxCars: 4,
        carsPerCarSet: 2,
        defaultCars: 2,
        carLength: 25.29,
        trainWidth: 3.0,
        capacityPerCar: 213,
        doorsPerCarPerSide: 2,
        carCost: 2_600_000,
      },
    },
    {
      id: ID.sfe400,
      base: ["commuter-rail"],
      tracks: [ID.mlElec],
      name: "SFE-400",
      catenary: true,
      description:
        "Electric (3 kV DC) CRRC Sifang EMU in 3-car sets, runs as 3 cars or 6 coupled. EFE Central (Santiago-Rancagua) and Valparaiso. Requires Mainline Tracks (Electrified).",
      color: "#dc2626",
      stats: {
        ...EFE,
        maxSpeed: kmh(140),
        maxAcceleration: 1.0,
        maxDeceleration: 1.0,
        minCars: 3,
        maxCars: 6,
        carsPerCarSet: 3,
        defaultCars: 3,
        carLength: 25.29,
        trainWidth: 3.0,
        capacityPerCar: 239,
        doorsPerCarPerSide: 2,
        carCost: 2_500_000,
      },
    },
    {
      id: ID.xtModular,
      base: ["commuter-rail"],
      tracks: [ID.mlElec],
      name: "X'Trapolis Modular",
      catenary: true,
      description:
        "Electric (3 kV DC) Alstom X'Trapolis EMU in 2-car sets (46 m), runs as 2 cars or 4 coupled. Rancagua Express / Nos-Estacion Central and Valparaiso. Requires Mainline Tracks (Electrified).",
      color: "#ea580c",
      stats: {
        ...EFE,
        maxSpeed: kmh(120),
        maxAcceleration: 1.0,
        maxDeceleration: 1.1,
        minCars: 2,
        maxCars: 4,
        carsPerCarSet: 2,
        defaultCars: 2,
        carLength: 23,
        trainWidth: 2.94,
        capacityPerCar: 260,
        doorsPerCarPerSide: 3,
        carCost: 2_800_000,
      },
    },
    {
      id: ID.xt100,
      base: ["commuter-rail"],
      tracks: [ID.mlElec],
      name: "X'Trapolis 100",
      catenary: true,
      description:
        "Electric (3 kV DC) Alstom X'Trapolis EMU in 2-car sets, runs as 2 cars or 4 coupled. Valparaiso (Merval). Requires Mainline Tracks (Electrified).",
      color: "#fb923c",
      stats: {
        ...EFE,
        maxSpeed: kmh(120),
        maxAcceleration: 1.0,
        maxDeceleration: 1.1,
        minCars: 2,
        maxCars: 4,
        carsPerCarSet: 2,
        defaultCars: 2,
        carLength: 23,
        trainWidth: 2.94,
        capacityPerCar: 245,
        doorsPerCarPerSide: 3,
        carCost: 2_500_000,
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // Fit check: warn if a train's longest set (maxCars x carLength + margin) is
  // longer than the maximum platform of any track it can use.
  // ---------------------------------------------------------------------------
  function checkFit() {
    for (const t of TRAINS) {
      const longest = t.stats.maxCars * t.stats.carLength + STATION_MARGIN;
      for (const trackId of t.tracks) {
        const track = trackById(trackId);
        const max = track.stats.maxStationLength;
        if (longest > max + 1e-9)
          console.warn(
            TAG,
            `${t.name}: longest set needs ${longest.toFixed(1)} m but ${track.name} allows at most ${max} m`,
          );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Register: tracks first, then trains
  // ---------------------------------------------------------------------------
  try {
    checkFit();
    for (const t of TRACKS) api.trains.registerTrainType(buildTrack(t));
    for (const t of TRAINS) api.trains.registerTrainType(buildTrain(t));
    console.log(
      TAG,
      `registered ${TRACKS.length} track types and ${TRAINS.length} train types`,
    );
  } catch (err) {
    console.error(TAG, "registration failed:", err);
  }
})();
