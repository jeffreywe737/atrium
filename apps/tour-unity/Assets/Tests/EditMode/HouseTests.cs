using System.IO;
using Atrium.Tour.House;
using NUnit.Framework;
using UnityEngine;

namespace Atrium.Tour.Tests
{
    public class HouseTests
    {
        private static HouseDescription Load(string layout) =>
            JsonUtility.FromJson<HouseDescription>(File.ReadAllText(Path.Combine(Application.streamingAssetsPath, "houses", layout + ".json")));

        [TestCase("apartment")] [TestCase("villa")]
        public void EveryRoomIsReachableThroughDoors(string layout)
        {
            var h = Load(layout);
            foreach (var r in h.rooms) Assert.IsNotNull(h.RoomPath(h.rooms[0].id, r.id), r.id);
        }

        [Test] public void FindsTheRoomAtAPoint()
        {
            var h = Load("apartment");
            var living = h.Get("living");
            Assert.AreEqual("living", h.RoomAt(living.Center.x, living.Center.y).id);
        }

        [Test] public void WallsLeaveGapsForDoors()
        {
            var h = Load("apartment");
            var segs = HouseBuilder.WallSegments(h);
            foreach (var d in h.doors)
                foreach (var (a, b) in segs)
                    Assert.IsFalse(Covers(a, b, d.Center), $"a wall covers the {d.a}–{d.b} doorway");
        }

        private static bool Covers(Vector2 a, Vector2 b, Vector2 p)
        {
            if (Mathf.Abs(a.y - b.y) < 1e-3f && Mathf.Abs(p.y - a.y) < 1e-3f) return p.x > Mathf.Min(a.x, b.x) + 1e-3f && p.x < Mathf.Max(a.x, b.x) - 1e-3f;
            if (Mathf.Abs(a.x - b.x) < 1e-3f && Mathf.Abs(p.x - a.x) < 1e-3f) return p.y > Mathf.Min(a.y, b.y) + 1e-3f && p.y < Mathf.Max(a.y, b.y) - 1e-3f;
            return false;
        }
    }
}
