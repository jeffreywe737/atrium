using System;
using Atrium.Tour.Protocol;
using NUnit.Framework;

namespace Atrium.Tour.Tests
{
    public class ProtocolTests
    {
        [Test] public void DecodesGoToRoom()
        {
            var m = TourProtocol.DecodeAppMessage("{\"v\":1,\"msg\":{\"type\":\"goToRoom\",\"room\":\"living\"}}");
            Assert.IsInstanceOf<GoToRoomMsg>(m);
            Assert.AreEqual("living", ((GoToRoomMsg)m).room);
        }

        [Test] public void RejectsOtherVersions() =>
            Assert.Throws<FormatException>(() => TourProtocol.DecodeAppMessage("{\"v\":2,\"msg\":{\"type\":\"focus\"}}"));

        [Test] public void RejectsOutOfRangeInput() =>
            Assert.Throws<FormatException>(() => TourProtocol.DecodeAppMessage("{\"v\":1,\"msg\":{\"type\":\"input\",\"move\":3}}"));

        [Test] public void PartialInputKeepsOtherAxesNull()
        {
            var m = (InputMsg)TourProtocol.DecodeAppMessage("{\"v\":1,\"msg\":{\"type\":\"input\",\"turn\":-1}}");
            Assert.IsNull(m.move); Assert.AreEqual(-1f, m.turn);
        }

        [Test] public void PlanSpaceRoundTrips()
        {
            var u = PlanSpace.ToUnity(3f, -2f);
            var (x, z) = PlanSpace.FromUnity(u);
            Assert.AreEqual(3f, x, 1e-5); Assert.AreEqual(-2f, z, 1e-5);
            Assert.AreEqual(1.2f, PlanSpace.UnityDegreesToYaw(PlanSpace.YawToUnityDegrees(1.2f)), 1e-5);
        }
    }
}
