using Atrium.Tour.House;
using Atrium.Tour.Protocol;
using UnityEngine;

namespace Atrium.Tour.CameraRig
{
    /// <summary>Whole-home view from above at an angle; orbits slowly. Ceilings are hidden on a layer this camera culls.</summary>
    public class DollhouseCamera : MonoBehaviour
    {
        public Camera cam;
        public float distance = 18f, pitch = 55f, orbitSpeed = 6f;
        private Vector3 center;
        private float yaw = 35f;

        public void SetActive(bool on, HouseDescription house)
        {
            cam.enabled = on;
            if (!on || house == null || house.rooms.Count == 0) return;
            float x0 = float.MaxValue, x1 = float.MinValue, z0 = float.MaxValue, z1 = float.MinValue;
            foreach (var r in house.rooms) { x0 = Mathf.Min(x0, r.x0); x1 = Mathf.Max(x1, r.x1); z0 = Mathf.Min(z0, r.z0); z1 = Mathf.Max(z1, r.z1); }
            center = PlanSpace.ToUnity((x0 + x1) / 2f, (z0 + z1) / 2f);
            distance = Mathf.Max(x1 - x0, z1 - z0) * 1.35f;
        }

        private void LateUpdate()
        {
            if (!cam.enabled) return;
            yaw += orbitSpeed * Time.deltaTime;
            var rot = Quaternion.Euler(pitch, yaw, 0);
            cam.transform.SetPositionAndRotation(center + rot * new Vector3(0, 0, -distance), rot);
        }
    }
}
