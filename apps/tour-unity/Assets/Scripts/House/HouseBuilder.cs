using System.Collections.Generic;
using System.Linq;
using Atrium.Tour.Protocol;
using UnityEngine;

namespace Atrium.Tour.House
{
    /// <summary>
    /// Builds walkable geometry from a HouseDescription: floors, walls with door openings and
    /// colliders (the player cannot walk through walls). Scanned homes (glTF) skip this and use
    /// the scan's own mesh, with these colliders still generated from the plan.
    /// </summary>
    public class HouseBuilder : MonoBehaviour
    {
        public Material floorMaterial, wallMaterial, outdoorMaterial;
        public float wallThickness = 0.12f;

        public Transform Build(HouseDescription house)
        {
            var root = new GameObject("House").transform;
            root.SetParent(transform, false);
            foreach (var r in house.rooms) BuildFloor(root, r);
            foreach (var wall in WallSegments(house)) BuildWall(root, wall.a, wall.b, house.ceilingHeight);
            return root;
        }

        private void BuildFloor(Transform root, Room r)
        {
            var floor = GameObject.CreatePrimitive(PrimitiveType.Cube);
            floor.name = "Floor_" + r.id;
            floor.transform.SetParent(root, false);
            var c = r.Center;
            floor.transform.localPosition = PlanSpace.ToUnity(c.x, c.y, -0.05f);
            floor.transform.localScale = new Vector3(r.Width, 0.1f, r.Depth);
            floor.GetComponent<Renderer>().sharedMaterial = r.outdoor ? outdoorMaterial : floorMaterial;
        }

        private void BuildWall(Transform root, Vector2 a, Vector2 b, float height)
        {
            var len = Vector2.Distance(a, b);
            if (len < 0.05f) return;
            var wall = GameObject.CreatePrimitive(PrimitiveType.Cube);
            wall.name = "Wall";
            wall.transform.SetParent(root, false);
            var mid = (a + b) / 2f;
            wall.transform.localPosition = PlanSpace.ToUnity(mid.x, mid.y, height / 2f);
            var alongX = Mathf.Abs(a.y - b.y) < 0.001f;
            wall.transform.localScale = alongX ? new Vector3(len, height, wallThickness) : new Vector3(wallThickness, height, len);
            wall.GetComponent<Renderer>().sharedMaterial = wallMaterial;
        }

        /// <summary>Room edges, de-duplicated and cut where doors are.</summary>
        public static List<(Vector2 a, Vector2 b)> WallSegments(HouseDescription house)
        {
            var segs = new List<(Vector2, Vector2)>();
            var seen = new HashSet<string>();
            foreach (var r in house.rooms)
            {
                if (r.outdoor) continue;
                // edges along x (constant z) and along z (constant x)
                AddEdge(house, segs, seen, "z", r.z0, r.x0, r.x1);
                AddEdge(house, segs, seen, "z", r.z1, r.x0, r.x1);
                AddEdge(house, segs, seen, "x", r.x0, r.z0, r.z1);
                AddEdge(house, segs, seen, "x", r.x1, r.z0, r.z1);
            }
            return segs;
        }

        private static void AddEdge(HouseDescription house, List<(Vector2, Vector2)> segs, HashSet<string> seen, string axis, float c, float from, float to)
        {
            var key = $"{axis}:{c:F2}:{from:F2}:{to:F2}";
            if (!seen.Add(key)) return;
            var cuts = house.doors.Where(d => d.axis == axis && Mathf.Abs(d.c - c) < 0.01f && d.to > from && d.from < to)
                                  .OrderBy(d => d.from).ToList();
            var start = from;
            foreach (var d in cuts)
            {
                if (d.from > start) segs.Add(Seg(axis, c, start, d.from));
                start = Mathf.Max(start, d.to);
            }
            if (start < to) segs.Add(Seg(axis, c, start, to));
        }

        private static (Vector2, Vector2) Seg(string axis, float c, float a, float b) =>
            axis == "z" ? (new Vector2(a, c), new Vector2(b, c)) : (new Vector2(c, a), new Vector2(c, b));
    }
}
