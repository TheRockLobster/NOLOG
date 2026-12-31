using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using BepInEx;
using Newtonsoft.Json;
using UnityEngine;

namespace NOXMFD.Logistics
{
    [BepInPlugin("com.parker.noxmfd.logistics", "NOXMFD Logistics", "0.4.0")]
    [BepInDependency("com.roque.NOXMFD", "0.94.4")]
    public sealed class Plugin : BaseUnityPlugin
    {
        const string Id = "parker-logistics";
        float nextAt;
        LevelInfo? level;
        bool registered;
        bool loggedError;
        void Awake()
        {
            registered = global::NOXMFD.Api.RegisterExtension(Id, "LOGISTICS", Resolve);
            if (registered) Logger.LogInfo("LOGISTICS registered; read-only friendly base dashboard.");
            else Logger.LogError("LOGISTICS registration failed.");
        }
        static byte[]? Resolve(string relPath)
        {
            var name = relPath switch { "" => "page.html", "page.html" => "page.html", "page.css" => "page.css", "page.js" => "page.js", "logistics-ui.js" => "logistics-ui.js", "map-gesture.js" => "map-gesture.js", _ => null };
            if (name == null) return null;
            using var s = typeof(Plugin).Assembly.GetManifestResourceStream("NOXMFD.Logistics.web." + name);
            if (s == null) return null;
            using var ms = new MemoryStream(); s.CopyTo(ms); return ms.ToArray();
        }
        void Update()
        {
            if (!registered || Time.unscaledTime < nextAt) return;
            nextAt = Time.unscaledTime + 2f;
            try
            {
                if (!MissionManager.IsRunning)
                {
                    level = null;
                    Publish(new { ready = false, reason = "Waiting for a mission", bases = Array.Empty<object>() }); return;
                }
                bool multiplayer = GameManager.gameState == GameState.Multiplayer;
                if (!multiplayer && GameManager.gameState != GameState.SinglePlayer)
                {
                    level = null;
                    Publish(new { ready = false, reason = "Waiting for an active player mission", bases = Array.Empty<object>() }); return;
                }
                if (level == null) level = UnityEngine.Object.FindFirstObjectByType<LevelInfo>();
                var map = level != null ? level.LoadedMapSettings : null;
                var bases = new List<object>();
                if (multiplayer)
                {
                    // Mirror only friendly airbase and building icons the player's native map already holds.
                    // Never query the scene-wide airbase registry or stocks in multiplayer.
                    var nativeMap = SceneSingleton<DynamicMap>.i;
                    if (!GameManager.GetLocalHQ(out FactionHQ localHQ) || localHQ == null ||
                        nativeMap == null || nativeMap.HQ != localHQ || !DynamicMap.AllowedToOpen)
                    {
                        Publish(new { ready = false, readOnly = true, reason = "MP: waiting for your native map", bases = Array.Empty<object>() }); return;
                    }
                    var visibleBuildings = new HashSet<Building>();
                    foreach (var icon in nativeMap.mapIcons.OfType<UnitMapIcon>())
                        if (icon != null && icon.gameObject.activeSelf && icon.unit is Building building &&
                            building.NetworkHQ == localHQ && localHQ.TryGetKnownPosition(building, out _))
                            visibleBuildings.Add(building);
                    var seen = new HashSet<Airbase>();
                    foreach (var icon in nativeMap.mapIcons.OfType<AirbaseMapIcon>())
                    {
                        if (icon == null || !icon.gameObject.activeSelf) continue;
                        var b = icon.airbase;
                        if (b == null || b.CurrentHQ != localHQ || !seen.Add(b)) continue;
                        try { bases.Add(ReadVisibleBase(b, visibleBuildings)); }
                        catch (Exception e) { if (!loggedError) { Logger.LogWarning("A native map base was unavailable: " + e.GetType().Name); loggedError = true; } }
                    }
                }
                else
                {
                var all = MissionManager.GetAllAirbase();
                if (all != null)
                    foreach (var pair in all)
                    {
                        var b = pair.Value;
                        if (b == null || b.CurrentHQ == null || !GameManager.IsLocalHQ(b.CurrentHQ)) continue;
                        try { bases.Add(ReadBase(pair.Key,b)); }
                        catch(Exception e) { if (!loggedError) { Logger.LogWarning("A friendly base record was unavailable: " + e.GetType().Name); loggedError=true; } }
                    }
                }
                bool mapReady = map != null && map.MapSize.x > 0 && map.MapSize.y > 0;
                Publish(new { ready = true, readOnly = multiplayer, sampledAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(), reason = bases.Count == 0 ? (multiplayer ? "MP: open the in-game map to show native base icons" : "No friendly bases available") : "", mission = MissionManager.CurrentMission?.Name ?? "", map = mapReady ? new { name=map!.name, width=map.MapSize.x, height=map.MapSize.y, reachWidth = map.GridSizeX > 0 ? map.GridSizeX*10000f : map.MapSize.x, reachHeight=map.GridSizeY>0?map.GridSizeY*10000f:map.MapSize.y } : null, bases });
            }
            catch (Exception e)
            {
                if (!loggedError) { Logger.LogWarning("Logistics data unavailable: " + e.GetType().Name); loggedError=true; }
                Publish(new { ready = false, reason = "Game logistics data unavailable", bases = Array.Empty<object>() });
            }
        }
        private static void Publish(object snapshot) => global::NOXMFD.Api.PublishSlice(Id, JsonConvert.SerializeObject(snapshot));
        private static bool Finite(float x) => !float.IsNaN(x) && !float.IsInfinity(x);
        private static object ReadVisibleBase(Airbase b, HashSet<Building> visibleBuildings)
        {
            var pos = (b.center != null ? b.center : b.transform).GlobalPosition();
            var buildings = (b.buildings ?? new List<Building>()).Where(x => x != null && visibleBuildings.Contains(x)).ToArray();
            int total = buildings.Length, working = buildings.Count(x => !x.disabled);
            int damaged = buildings.Count(x => x.needsRepair || x.disabled);
            // Lack of a visible icon is not evidence of destruction, repair need, full stocks or readiness.
            string status = b.disabled ? "Disabled" : damaged > 0 ? "Damaged" : "Unknown";
            string key = "mp-" + b.GetInstanceID().ToString();
            string? display = b.SavedAirbase?.DisplayName;
            return new { id = key, name = string.IsNullOrWhiteSpace(display) ? key : display,
                x = Finite(pos.x) ? (float?)pos.x : null, z = Finite(pos.z) ? (float?)pos.z : null,
                status, total, working, damaged, partial = true,
                hangars = Array.Empty<object>(), repair = Array.Empty<object>(),
                ammoPercent = (double?)null, ammoSources = 0, fuelPercent = (double?)null, refuelServices = (int?)null };
        }
        private static object ReadBase(string key, Airbase b)
        {
            var pos=(b.center != null ? b.center : b.transform).GlobalPosition();
            var buildings = (b.buildings ?? new List<Building>()).Where(x=>x!=null).ToArray();
            int total=buildings.Length, working=buildings.Count(x=>!x.disabled), damaged=buildings.Count(x=>x.needsRepair || x.disabled);
            var hangars = (b.hangars ?? new List<Hangar>()).Where(h=>h!=null && h.attachedUnit!=null && h.attachedUnit.definition!=null)
                .GroupBy(h=>h.attachedUnit.definition.code).Select(h=>new { type=h.Key, total=h.Count(), working=h.Count(x=>!b.disabled&&!x.Disabled) }).ToArray();
            var repair = buildings.Where(x=>x.needsRepair||x.disabled).GroupBy(x=>x.definition?.code ?? "Unknown").Select(g=>new {type=g.Key, count=g.Count(), disabled=g.Count(x=>x.disabled)}).ToArray();
            var rear = new HashSet<Rearmer>();
            var fuel = new HashSet<FuelTank>();
            int refuelServices=0;
            foreach(var building in buildings)
            {
                if (building.disabled) continue;
                foreach(var r in building.GetComponentsInChildren<Rearmer>(true))
                    if(r!=null && r.attachedUnit==building && r.isActiveAndEnabled) rear.Add(r);
                if (building.GetComponentsInChildren<Refueler>(true).Any(r=>r!=null&&r.isActiveAndEnabled))
                {
                    refuelServices++;
                    foreach(var tank in building.GetComponentsInChildren<FuelTank>(true)) if(tank!=null) fuel.Add(tank);
                }
            }
            var ammo = rear.Where(r=>Finite(r.Capacity)&&Finite(r.GetMaxCapacity())&&r.GetMaxCapacity()>0).ToArray();
            var tanks=fuel.Where(t=>Finite(t.GetLevel())&&Finite(t.GetCapacity())&&t.GetCapacity()>0).ToArray();
            double ac=ammo.Sum(r=>(double)r.GetMaxCapacity()), ar=ammo.Sum(r=>(double)Math.Max(0,Math.Min(r.Capacity,r.GetMaxCapacity())));
            double fc=tanks.Sum(t=>(double)t.GetCapacity()), fr=tanks.Sum(t=>(double)Math.Max(0,Math.Min(t.GetLevel(),t.GetCapacity())));
            string status=total==0?"Unknown":working==0?"Destroyed":b.disabled?"Disabled":damaged>0?"Damaged":"Operational";
            string? display=b.SavedAirbase?.DisplayName;
            return new { id=key, name=string.IsNullOrWhiteSpace(display)?key:display, x=Finite(pos.x)?(float?)pos.x:null,z=Finite(pos.z)?(float?)pos.z:null,status,total,working,damaged,
                hangars,repair, ammoRemaining=ac>0?(double?)ar:null,ammoCapacity=ac>0?(double?)ac:null,ammoPercent=ac>0?(double?)(ar/ac*100):null,ammoSources=ammo.Length,
                fuelPercent=fc>0?(double?)(fr/fc*100):null,refuelServices };
        }
    }
}