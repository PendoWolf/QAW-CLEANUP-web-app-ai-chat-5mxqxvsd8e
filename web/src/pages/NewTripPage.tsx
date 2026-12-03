import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { daysUntilStart, tripLengthDays } from "../analytics/pendo";
import { tripsApi, type NewTrip } from "../api/trips";
import { useAuth } from "../auth/AuthContext";
import { TripForm } from "../components/TripForm";

/** Plans a new trip, then goes back to the trip list. */
export function NewTripPage() {
  const navigate = useNavigate();
  const { user, account } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const createTrip = async (trip: NewTrip) => {
    try {
      setError(null);
      const created = await tripsApi.create(trip);
      // Tracks that the API created the trip, before leaving the page.
      window.pendo?.track("trip_created", {
        tripId: created.id,
        destination: created.destination,
        travelers: created.travelers,
        tripLengthDays: tripLengthDays(created),
        daysUntilStart: daysUntilStart(created),
        accountPlan: account?.plan ?? "unknown",
        userRole: user?.role ?? "unknown",
      });
      navigate("/trips");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <TripForm heading="Plan a trip" submitLabel="Add trip" onSubmit={createTrip} />
      {error && <p className="error">{error}</p>}
    </>
  );
}
