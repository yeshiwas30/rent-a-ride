import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { MdCurrencyRupee } from "react-icons/md";
import { IoMdTime } from "react-icons/io";
import { CiCalendarDate } from "react-icons/ci";
import { CiLocationOn } from "react-icons/ci";
import { IoMdClose } from "react-icons/io";

export default function Orders() {
  const { _id } = useSelector((state) => state.user.currentUser);
  const [bookings, setBookings] = useState([]);
  
  // ✅ State for Dropdown Selections & Filters
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [availableDistricts, setAvailableDistricts] = useState([]);
  const [availableLocations, setAvailableLocations] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = async () => {
    try {
      const res = await fetch("/api/user/findBookingsOfUser", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: _id }),
      });

      const data = await res.json();
      if (data) {
        setBookings(data);
        
        // ✅ Extract unique locations and districts from the user's real bookings
        const uniqueDists = [...new Set(data.map(b => b.vehicleId?.district).filter(Boolean))];
        const uniqueLocs = [...new Set(data.map(b => b.pickUpLocation).filter(Boolean))];
        
        setAvailableDistricts(uniqueDists);
        setAvailableLocations(uniqueLocs);
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const openDetails = (booking) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  // ✅ Client-side filtering logic based on dropdown selections
  const filteredBookings = bookings.filter((cur) => {
    const matchDistrict = selectedDistrict ? cur.vehicleId?.district === selectedDistrict : true;
    const matchLocation = selectedLocation ? cur.pickUpLocation === selectedLocation : true;
    return matchDistrict && matchLocation;
  });

  return (
    <div className="max-w-4xl mx-auto py-20 px-4">
      <h1 className="text-4xl font-semibold mb-2">Your Bookings</h1>
      <p className="text-sm text-gray-600 mb-6">Check out all of your Bookings</p>

      {/* ================= ✅ NEW: SELECT DROP-DOWN FILTER PANEL ================= */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Filter by District</label>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="w-full p-2.5 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 text-sm focus:outline-none"
          >
            <option value="">All Districts</option>
            {availableDistricts.map((dist, idx) => (
              <option key={idx} value={dist}>{dist}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Filter by Pickup Location</label>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="w-full p-2.5 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 text-sm focus:outline-none"
          >
            <option value="">All Locations</option>
            {availableLocations.map((loc, idx) => (
              <option key={idx} value={loc}>{loc}</option>
            ))}
          </select>
        </div>
      </div>
      {/* ========================================================================= */}

      <div className="mb-8">
        {filteredBookings && filteredBookings.length > 0 ? (
          filteredBookings.map((cur, idx) => {
            const pickupDate = new Date(cur.pickupDate);
            const dropoffDate = new Date(cur.dropOffDate);
            const vehicle = cur.vehicleId || {};

            return (
              <div
                className="bg-white border border-gray-200 shadow-sm rounded-lg p-4 md:px-10 md:py-5 mb-4"
                key={idx}
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="mb-4 flex justify-center items-center">
                    <img
                      alt={vehicle.name || "Vehicle"}
                      className="w-full h-auto max-h-[150px] bg-gray-50 rounded"
                      src={vehicle.image ? vehicle.image[0] : ""}
                      style={{ objectFit: "contain" }}
                    />
                  </div>

                  <div className="col-span-2">
                    <h3 className="text-lg font-semibold mb-1 text-gray-800">
                      {vehicle.name || "Vehicle Rental"}
                    </h3>
                    <p className="text-gray-600 text-sm mb-1">
                      <span className="font-bold">Booking ID:</span> {cur._id}
                    </p>
                    {vehicle.district && (
                      <p className="text-xs text-gray-500 mb-2">
                        <span className="font-semibold">District:</span> {vehicle.district}
                      </p>
                    )}
                    <p className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-1">
                      <MdCurrencyRupee /> {cur.totalPrice}
                    </p>
                    
                    <div className="flex justify-between border-t border-gray-100 pt-4">
                      <div>
                        <div className="font-medium text-xs text-gray-400 uppercase tracking-wider mb-1">
                          Pick up
                        </div>
                        <p className="text-black text-sm font-semibold flex items-center gap-1 capitalize">
                          <CiLocationOn /> {cur.pickUpLocation}
                        </p>
                        <div className="text-xs text-gray-500 mt-1 flex flex-col gap-0.5">
                          <span className="flex items-center gap-1">
                            <CiCalendarDate /> {pickupDate.toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <IoMdTime /> {pickupDate.getHours()}:{String(pickupDate.getMinutes()).padStart(2, '0')}
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="font-medium text-xs text-gray-400 uppercase tracking-wider mb-1">
                          Drop off
                        </div>
                        <p className="text-black text-sm font-semibold flex items-center gap-1 capitalize">
                          <CiLocationOn /> {cur.dropOffLocation}
                        </p>
                        <div className="text-xs text-gray-500 mt-1 flex flex-col gap-0.5">
                          <span className="flex items-center gap-1">
                            <CiCalendarDate /> {dropoffDate.toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <IoMdTime /> {dropoffDate.getHours()}:{String(dropoffDate.getMinutes()).padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex mt-6 justify-between items-center">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${
                        cur.status === "booked" ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"
                      }`}>
                        {cur.status}
                      </span>
                      <button
                        className="text-white bg-gray-800 hover:bg-gray-900 font-medium rounded-lg text-sm px-5 py-2"
                        onClick={() => openDetails(cur)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="font-extrabold text-black flex justify-center items-center min-h-[300px]">
            No Bookings match your criteria.
          </div>
        )}
      </div>

      {/* ================= MODAL COMPONENT ================= */}
      {isModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4 transition-opacity">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 rounded-full p-1 bg-gray-100 hover:bg-gray-200 transition"
            >
              <IoMdClose size={24} />
            </button>

            <h2 className="text-2xl font-bold mb-4 text-gray-800 border-b pb-2">
              Booking Details
            </h2>

            <div className="space-y-4">
              <div className="flex gap-4 items-center bg-gray-50 p-3 rounded-lg">
                <img
                  src={selectedBooking.vehicleId?.image?.[0] || ""}
                  alt="Vehicle"
                  className="w-24 h-16 object-contain bg-white rounded border border-gray-200"
                />
                <div>
                  <h4 className="font-bold text-gray-800">
                    {selectedBooking.vehicleId?.name || "Vehicle"}
                  </h4>
                  <p className="text-xs text-gray-500">ID: {selectedBooking._id}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm border-b pb-4">
                <div>
                  <span className="block text-xs font-semibold text-gray-400 uppercase">Status</span>
                  <span className="inline-block mt-1 font-bold text-blue-600 capitalize">
                    {selectedBooking.status}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-gray-400 uppercase">Total Paid</span>
                  <span className="font-bold text-gray-900 text-lg flex items-center mt-0.5">
                    <MdCurrencyRupee /> {selectedBooking.totalPrice}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="block text-xs font-bold text-gray-400 uppercase mb-1">Pick up Info</span>
                  <p className="text-sm font-semibold capitalize">{selectedBooking.pickUpLocation}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {new Date(selectedBooking.pickupDate).toLocaleString()}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="block text-xs font-bold text-gray-400 uppercase mb-1">Drop off Info</span>
                  <p className="text-sm font-semibold capitalize">{selectedBooking.dropOffLocation}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {new Date(selectedBooking.dropOffDate).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold px-4 py-2 rounded-lg text-sm transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}