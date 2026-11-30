// Sends engine→app messages to the Atrium web app (see apps/web/src/engine/unity/UnityTourEngine.ts).
mergeInto(LibraryManager.library, {
  AtriumEmit: function (jsonPtr) {
    var json = UTF8ToString(jsonPtr);
    if (window.__atriumTour && typeof window.__atriumTour.emit === 'function') window.__atriumTour.emit(json);
  },
});
