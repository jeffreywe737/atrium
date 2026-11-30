using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Atrium.Tour.House
{
    /// <summary>
    /// Engine-readable description of a home (same JSON the web engine uses; see
    /// packages/tour-protocol/houses/*.json and the "house" column of the tours table).
    /// </summary>
    [Serializable]
    public class HouseDescription
    {
        public int version;
        public string layout;
        public float ceilingHeight = 2.8f;
        public List<Room> rooms = new();
        public List<Door> doors = new();

        public Room RoomAt(float x, float z, float margin = 0f) =>
            rooms.FirstOrDefault(r => x >= r.x0 - margin && x <= r.x1 + margin && z >= r.z0 - margin && z <= r.z1 + margin);

        public Room Get(string id) => rooms.FirstOrDefault(r => r.id == id);

        /// <summary>Shortest room sequence through doorways (breadth-first), or null.</summary>
        public List<string> RoomPath(string from, string to)
        {
            if (from == to) return new List<string> { from };
            var prev = new Dictionary<string, string> { [from] = null };
            var queue = new Queue<string>(); queue.Enqueue(from);
            while (queue.Count > 0)
            {
                var cur = queue.Dequeue();
                foreach (var d in doors)
                {
                    var next = d.a == cur ? d.b : d.b == cur ? d.a : null;
                    if (next == null || prev.ContainsKey(next)) continue;
                    prev[next] = cur;
                    if (next == to)
                    {
                        var path = new List<string> { to };
                        for (var p = cur; p != null; p = prev[p]) path.Insert(0, p);
                        return path;
                    }
                    queue.Enqueue(next);
                }
            }
            return null;
        }

        public Door DoorBetween(string a, string b) => doors.FirstOrDefault(d => (d.a == a && d.b == b) || (d.a == b && d.b == a));
    }

    [Serializable]
    public class Room
    {
        public string id, name, kind;
        public bool outdoor;
        public float x0, x1, z0, z1, standX, standZ, look;
        public float Width => x1 - x0;
        public float Depth => z1 - z0;
        public Vector2 Center => new((x0 + x1) / 2f, (z0 + z1) / 2f);
    }

    [Serializable]
    public class Door
    {
        public string a, b, axis;     // axis "z": wall along x at z = c ; axis "x": wall along z at x = c
        public float c, from, to, height = 2.2f;
        public bool open, sliding;
        public Vector2 Center => axis == "z" ? new Vector2((from + to) / 2f, c) : new Vector2(c, (from + to) / 2f);
    }
}
