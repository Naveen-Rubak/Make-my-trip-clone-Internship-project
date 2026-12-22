import { getflight, gethotel, getHomeContent } from "@/api";
import Loader from "@/components/Loader";
import { SearchSelect } from "@/components/SearchSelect";
import SignupDialog from "@/components/SignupDialog";
import PersonalizedRecommendations from "@/components/PersonalizedRecommendations";
import Home3DRoomShowcase from "@/components/Rooms/Home3DRoomShowcase";
import { Button } from "@/components/ui/button";
import {
  Bus,
  Calendar,
  Car,
  CreditCard,
  HomeIcon,
  Hotel,
  MapPin,
  Plane,
  QrCode,
  Shield,
  Star,
  Train,
  Umbrella,
  Users,
} from "lucide-react";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";

const AIRPORT_CODES: Record<string, string> = {
  delhi: "DEL",
  "new delhi": "DEL",
  mumbai: "BOM",
  bengaluru: "BLR",
  bangalore: "BLR",
  goa: "GOI",
  kolkata: "CCU",
  chennai: "MAA",
  hyderabad: "HYD",
  ahmedabad: "AMD",
  pune: "PNQ",
  kochi: "COK",
  cochin: "COK",
  jaipur: "JAI",
  lucknow: "LKO",
  udaipur: "UDR",
  chandigarh: "IXC",
  varanasi: "VNS",
  amritsar: "ATQ",
  srinagar: "SXR",
  patna: "PAT",
  indore: "IDR",
  bhubaneswar: "BBI",
  guwahati: "GAU",
  dubai: "DXB",
  singapore: "SIN",
  bangkok: "BKK",
  london: "LHR",
  abudhabi: "AUH",
  doha: "DOH",
  male: "MLE",
  newdelhi: "DEL",
};

function getBaseCity(str: string): string {
  if (!str) return "";
  return str.replace(/\s*\([A-Za-z0-9\s]+\)\s*/g, "").trim();
}

function getCodeFromCity(str: string): string {
  if (!str) return "";
  const match = str.match(/\(([A-Za-z0-9]{3})\)/);
  if (match) return match[1].toUpperCase();
  const base = getBaseCity(str).toLowerCase().replace(/\s+/g, "");
  return AIRPORT_CODES[base] || "";
}

function matchCity(recordCity: string, queryCity: string): boolean {
  if (!recordCity || !queryCity) return false;
  const recTrim = recordCity.trim().toLowerCase();
  const queryTrim = queryCity.trim().toLowerCase();

  if (recTrim === queryTrim) return true;

  const recBase = getBaseCity(recordCity).toLowerCase();
  const queryBase = getBaseCity(queryCity).toLowerCase();

  if (recBase && queryBase && recBase === queryBase) return true;

  const recCode = getCodeFromCity(recordCity);
  const qCode = getCodeFromCity(queryCity);
  if (recCode && qCode && recCode === qCode) return true;
  if (recCode && queryTrim === recCode.toLowerCase()) return true;

  if (recBase && queryBase && (recBase.includes(queryBase) || queryBase.includes(recBase))) return true;

  return false;
}

const POPULAR_FLIGHT_CITIES = [
  { value: "Delhi (DEL)", label: "Delhi (DEL)" },
  { value: "Mumbai (BOM)", label: "Mumbai (BOM)" },
  { value: "Bengaluru (BLR)", label: "Bengaluru (BLR)" },
  { value: "Goa (GOI)", label: "Goa (GOI)" },
  { value: "Kolkata (CCU)", label: "Kolkata (CCU)" },
  { value: "Chennai (MAA)", label: "Chennai (MAA)" },
  { value: "Hyderabad (HYD)", label: "Hyderabad (HYD)" },
  { value: "Pune (PNQ)", label: "Pune (PNQ)" },
  { value: "Ahmedabad (AMD)", label: "Ahmedabad (AMD)" },
  { value: "Kochi (COK)", label: "Kochi (COK)" },
];

const POPULAR_HOTEL_CITIES = [
  { value: "Goa", label: "Goa" },
  { value: "Delhi", label: "Delhi" },
  { value: "Mumbai", label: "Mumbai" },
  { value: "Bengaluru", label: "Bengaluru" },
  { value: "Jaipur", label: "Jaipur" },
  { value: "Kerala", label: "Kerala" },
  { value: "Manali", label: "Manali" },
  { value: "Udaipur", label: "Udaipur" },
  { value: "Shimla", label: "Shimla" },
];

export default function Home() {
  const [bookingtype, setbookingtype] = useState("flights");
  const [flightFrom, setFlightFrom] = useState("");
  const [flightTo, setFlightTo] = useState("");
  const [hotelLocation, setHotelLocation] = useState("");
  const todayIso = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, []);
  const [date, setdate] = useState(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });
  const [dateError, setDateError] = useState<string | null>(null);
  const [travelers, settravelers] = useState(1);
  const [searchresults, setsearchresult] = useState<any[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hotel, sethotel] = useState<any[]>([]);
  const [loading, setloading] = useState(true);
  const [flight, setflight] = useState<any[]>([]);
  const [homeContent, sethomeContent] = useState<any>(null);
  const user = useSelector((state: any) => state.user.user);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    const fetchdata = async () => {
      try {
        const [data, flightdata, content] = await Promise.all([
          gethotel(),
          getflight(),
          getHomeContent(),
        ]);
        if (!isMounted) return;
        sethotel(Array.isArray(data) ? data : []);
        setflight(Array.isArray(flightdata) ? flightdata : []);
        if (content) {
          sethomeContent(content);
        }
      } catch (error) {
        console.error("Fetch data error:", error);
      } finally {
        if (isMounted) {
          setloading(false);
        }
      }
    };

    fetchdata();
    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!router.isReady) return;
    const qFrom = typeof router.query.from === "string" ? router.query.from : "";
    const qTo = typeof router.query.to === "string" ? router.query.to : "";
    const qLoc = typeof router.query.location === "string" ? router.query.location : "";
    const qType = typeof router.query.type === "string" ? router.query.type : "";

    if (qLoc) {
      setbookingtype("hotels");
      setHotelLocation(qLoc);
    } else if (qFrom || qTo || qType === "flights") {
      setbookingtype("flights");
      if (qFrom) setFlightFrom(qFrom);
      if (qTo) setFlightTo(qTo);
    }
  }, [router.isReady, router.query]);

  const flightCityOptions = useMemo(() => {
    const cityMap = new Map<string, string>();
    (flight || []).forEach((f) => {
      [f?.from, f?.to].forEach((city) => {
        if (!city) return;
        const base = getBaseCity(city);
        if (!base) return;
        const key = base.toLowerCase();
        const code = getCodeFromCity(city);
        const formatted = code ? `${base} (${code})` : base;
        if (!cityMap.has(key) || (code && !cityMap.get(key)?.includes("("))) {
          cityMap.set(key, formatted);
        }
      });
    });
    const parsed = Array.from(cityMap.values())
      .sort((a, b) => a.localeCompare(b))
      .map((city) => ({ value: city, label: city }));
    return parsed.length > 0 ? parsed : POPULAR_FLIGHT_CITIES;
  }, [flight]);

  const hotelCityOptions = useMemo(() => {
    const citySet = new Set<string>();
    (hotel || []).forEach((h) => {
      if (!h?.location) return;
      const base = getBaseCity(h.location);
      if (base) citySet.add(base);
    });
    const parsed = Array.from(citySet)
      .sort((a, b) => a.localeCompare(b))
      .map((city) => ({ value: city, label: city }));
    return parsed.length > 0 ? parsed : POPULAR_HOTEL_CITIES;
  }, [hotel]);

  const sortByRating = (items: any[]) =>
    [...(items || [])].sort((a, b) => {
      const ratingDiff = Number(b?.reviewsRating || b?.rating || 0) - Number(a?.reviewsRating || a?.rating || 0);
      if (ratingDiff !== 0) return ratingDiff;
      return Number(b?.reviewsCount || 0) - Number(a?.reviewsCount || 0);
    });

  const sortedHotels = useMemo(() => sortByRating(hotel), [hotel]);

  const topRatedHotels = useMemo(() => sortedHotels.slice(0, 4), [sortedHotels]);
  const otherHotels = useMemo(() => sortedHotels.slice(4), [sortedHotels]);

  const sortedFlights = useMemo(() => sortByRating(flight), [flight]);

  const filterResults = (
    type: string,
    flightList: any[],
    hotelList: any[],
    fromVal: string,
    toVal: string,
    locVal: string
  ) => {
    if (type === "flights") {
      let results = sortByRating(flightList);
      if (fromVal.trim()) {
        results = results.filter((f) => matchCity(f.from, fromVal));
      }
      if (toVal.trim()) {
        results = results.filter((f) => matchCity(f.to, toVal));
      }
      return results;
    }
    let results = sortByRating(hotelList);
    if (locVal.trim()) {
      results = results.filter((h) => matchCity(h.location, locVal));
    }
    return results;
  };

  // Keep search results automatically in sync once data finishes loading or filters change
  useEffect(() => {
    if (!hasSearched) return;
    setsearchresult(filterResults(bookingtype, flight, hotel, flightFrom, flightTo, hotelLocation));
  }, [hasSearched, bookingtype, flight, hotel, flightFrom, flightTo, hotelLocation]);

  const handlesearch = async () => {
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date < todayIso) {
      setDateError("Past dates cannot be booked. Please select today or a future date.");
      setdate(todayIso);
      setHasSearched(false);
      setsearchresult([]);
      return;
    }
    setDateError(null);
    setHasSearched(true);
    setIsSearching(true);

    try {
      let activeFlights = flight;
      let activeHotels = hotel;

      // Always fetch fresh data if local cache is empty (prevents race condition on initial load)
      if (bookingtype === "flights" && activeFlights.length === 0) {
        const freshFlights = await getflight();
        if (Array.isArray(freshFlights) && freshFlights.length > 0) {
          activeFlights = freshFlights;
          setflight(freshFlights);
        }
      } else if (bookingtype === "hotels" && activeHotels.length === 0) {
        const freshHotels = await gethotel();
        if (Array.isArray(freshHotels) && freshHotels.length > 0) {
          activeHotels = freshHotels;
          sethotel(freshHotels);
        }
      }

      setsearchresult(filterResults(bookingtype, activeFlights, activeHotels, flightFrom, flightTo, hotelLocation));
    } finally {
      setIsSearching(false);
    }
  };
  const parseTimeParts = (str: string): { hours: number; minutes: number } | null => {
    const m = String(str || "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!m) return null;
    let hours = parseInt(m[1], 10);
    const minutes = parseInt(m[2], 10);
    const ampm = m[3] ? m[3].toUpperCase() : null;
    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
    return { hours, minutes };
  };

  const formatDate = (
    dateString: string,
    selectedDate?: string,
    referenceDepTime?: string
  ): string => {
    if (!dateString) return "--";
    const trimmed = String(dateString).trim();
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };

    const parsedFull = new Date(trimmed);
    if (!isNaN(parsedFull.getTime())) {
      return parsedFull.toLocaleString("en-US", options);
    }

    const timeParts = parseTimeParts(trimmed);
    if (timeParts) {
      let baseDate = new Date();
      if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
        const [y, m, d] = selectedDate.split("-").map(Number);
        baseDate = new Date(y, m - 1, d);
      }
      baseDate.setHours(timeParts.hours, timeParts.minutes, 0, 0);

      // Handle overnight arrivals (e.g., 21:45 -> 00:35 next day)
      if (referenceDepTime) {
        const depParts = parseTimeParts(referenceDepTime);
        if (depParts && timeParts.hours * 60 + timeParts.minutes < depParts.hours * 60 + depParts.minutes) {
          baseDate.setDate(baseDate.getDate() + 1);
        }
      }
      return baseDate.toLocaleString("en-US", options);
    }

    return trimmed;
  };
  const handlebooknow = (id: any) => {
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date < todayIso) {
      setDateError("Past dates cannot be booked. Please select today or a future date.");
      setdate(todayIso);
      return;
    }
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (travelers > 0) params.set("travelers", String(travelers));
    const qs = params.toString() ? `?${params.toString()}` : "";
    if (bookingtype === "flights") {
      router.push(`/book-flight/${id}${qs}`);
    } else {
      router.push(`/book-hotel/${id}${qs}`);
    }
  };
  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-hidden bg-cover bg-center bg-fixed bg-no-repeat bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-950"
      style={{
        backgroundImage: `url("${
          homeContent?.heroBgUrl && !homeContent.heroBgUrl.includes('photo-1464037866556')
            ? homeContent.heroBgUrl
            : '/airport-bg.jpg'
        }")`,
      }}
    >
      <main className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 overflow-x-hidden">
        <nav className="bg-white rounded-xl shadow-lg mx-auto max-w-5xl mb-6 p-3 sm:p-4 overflow-x-auto w-full scrollbar-none overscroll-x-contain touch-pan-x">
          <div className="flex justify-between items-center min-w-max space-x-6 sm:space-x-8">
            <NavItem
              icon={<Plane />}
              text="Flights"
              active={bookingtype === "flights"}
              onClick={() => {
                setbookingtype("flights");
                setHasSearched(false);
                setsearchresult([]);
              }}
            />
            <NavItem
              icon={<Hotel />}
              text="Hotels"
              active={bookingtype === "hotels"}
              onClick={() => {
                setbookingtype("hotels");
                setHasSearched(false);
                setsearchresult([]);
              }}
            />
            <NavItem
              icon={
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              }
              text="Live Flight Radar"
              active={false}
              onClick={() => router.push("/flight-status")}
            />
            <NavItem icon={<HomeIcon />} text="Homestays" />
            <NavItem icon={<Umbrella />} text="Holiday" />
            <NavItem icon={<Train />} text="Trains" />
            <NavItem icon={<Bus />} text="Buses" />
            <NavItem icon={<Car />} text="Cabs" />
            <NavItem icon={<CreditCard />} text="Forex" />
            <NavItem icon={<Shield />} text="Insurance" />
          </div>
        </nav>

        <div className="relative z-30 bg-white rounded-xl shadow-lg mx-auto max-w-5xl p-4 sm:p-6 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {bookingtype === "flights" ? (
              <>
                <div className="col-span-1">
                  <SearchSelect
                    options={flightCityOptions}
                    isLoading={loading}
                    placeholder="From"
                    value={flightFrom}
                    onChange={setFlightFrom}
                    icon={<MapPin className="text-gray-400" />}
                    subtitle="Enter city or airport"
                  />
                </div>

                <div className="col-span-1">
                  <SearchSelect
                    options={flightCityOptions}
                    isLoading={loading}
                    placeholder="To"
                    value={flightTo}
                    onChange={setFlightTo}
                    icon={<MapPin className="text-gray-400" />}
                    subtitle="Enter city or airport"
                  />
                </div>
              </>
            ) : (
              <div className="col-span-1 md:col-span-2 lg:col-span-2">
                <SearchSelect
                  options={hotelCityOptions}
                  isLoading={loading}
                  placeholder="City"
                  value={hotelLocation}
                  onChange={setHotelLocation}
                  icon={<MapPin className="text-gray-400" />}
                  subtitle="Enter destination city"
                />
              </div>
            )}

            <div className="col-span-1">
              <SearchInput
                icon={<Calendar className="text-gray-400" />}
                placeholder="Date"
                value={date}
                min={todayIso}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const next = e.target.value;
                  if (next && next < todayIso) {
                    setDateError("Past dates are not allowed. Reset to today.");
                    setdate(todayIso);
                  } else {
                    setDateError(null);
                    setdate(next);
                  }
                }}
                subtitle="Select today or future"
                type="date"
              />
            </div>

            <div className="col-span-1">
              <SearchInput
                icon={<Users className="text-gray-400" />}
                placeholder="Travelers"
                value={travelers.toString()}
                min={1}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  settravelers(Math.max(1, parseInt(e.target.value) || 1))
                }
                subtitle="Number of travelers"
                type="number"
              />
            </div>

            <Button className="col-span-1 h-full font-bold shadow-md" onClick={handlesearch} disabled={isSearching}>
              {isSearching ? "SEARCHING..." : "SEARCH"}
            </Button>
          </div>
          {dateError && (
            <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
              {dateError}
            </div>
          )}
          {hasSearched && (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-xl font-semibold text-slate-800">
                  Search Results
                  <span className="ml-2 text-sm font-medium text-slate-500">
                    ({searchresults.length} {bookingtype === "flights" ? (searchresults.length === 1 ? "flight" : "flights") : (searchresults.length === 1 ? "hotel" : "hotels")})
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setHasSearched(false);
                    setsearchresult([]);
                    setFlightFrom("");
                    setFlightTo("");
                    setHotelLocation("");
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  Clear search
                </button>
              </div>
              {searchresults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                  {searchresults.map((result) => (
                    <div
                      key={result.id || result._id}
                      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-200 p-5 flex flex-col justify-between h-full"
                    >
                      {bookingtype === "flights" ? (
                        <div className="flex flex-col flex-1 justify-between h-full">
                          <div>
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                              <p className="font-bold text-base text-slate-900 truncate">
                                Flight Name: <span className="text-blue-700">{result.flightName}</span>
                              </p>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                                Daily • Pre-book
                              </span>
                            </div>

                            <div className="min-h-[3rem] flex items-center my-2.5">
                              <h3 className="font-bold text-base sm:text-lg text-slate-800 leading-snug">
                                {result.from} <span className="text-blue-500 font-normal mx-1">➔</span> {result.to}
                              </h3>
                            </div>

                            <div className="space-y-1.5 text-xs text-gray-600 bg-gray-50/80 rounded-lg p-3 border border-gray-100">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-medium text-gray-500 shrink-0">Departure Time:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                  {formatDate(result.departureTime, date)}
                                </span>
                              </div>
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-medium text-gray-500 shrink-0">Arrival Time:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                  {formatDate(result.arrivalTime, date, result.departureTime)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-auto pt-4 flex flex-col justify-end gap-2">
                            <p className="text-2xl font-black text-slate-900 mb-1">
                              ₹{result.price}
                            </p>
                            <Button
                              className="w-full font-bold shadow-sm hover:shadow transition-all bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-2.5"
                              onClick={() => handlebooknow(result.id || result._id)}
                            >
                              Book Now
                            </Button>
                            <button
                              type="button"
                              onClick={() => router.push(`/flight-status?flightNumber=${result.flightNo || result.flightNumber || "AI-101"}`)}
                              className="w-full text-center text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition py-1.5 flex items-center justify-center gap-1.5 border border-emerald-200"
                            >
                              <Plane className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Live Radar Status &rarr;</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col flex-1 justify-between h-full">
                          <div>
                            <div className="min-h-[3rem] flex items-center mb-2.5">
                              <h3 className="font-bold text-base sm:text-lg text-slate-800 leading-snug">
                                {result.hotelName}
                              </h3>
                            </div>
                            <div className="bg-gray-50/80 rounded-lg p-3 border border-gray-100 text-xs">
                              <p className="text-gray-600 font-medium">
                                City: <span className="text-gray-800 font-semibold">{result.location}</span>
                              </p>
                            </div>
                          </div>

                          <div className="mt-auto pt-4 flex flex-col justify-end">
                            <p className="text-2xl font-black text-slate-900 mb-3">
                              ₹{result.pricePerNight} <span className="text-xs font-normal text-gray-500">per night</span>
                            </p>
                            <Button
                              className="w-full font-bold shadow-sm hover:shadow transition-all bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-2.5"
                              onClick={() => handlebooknow(result.id || result._id)}
                            >
                              Book Now
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">
                  No {bookingtype} available for the selected criteria.
                </p>
              )}
            </div>
          )}
        </div>
        <div className="w-full max-w-7xl mx-auto px-0 sm:px-4">

          {topRatedHotels.length > 0 && (
            <section className="my-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 bg-slate-950/60 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40 mb-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                    Highest Guest Ratings
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Top Rated Hotels
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/hotel")}
                  className="text-sm font-semibold text-blue-200 hover:text-white transition-colors self-start sm:self-auto"
                >
                  View all hotels &rarr;
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {topRatedHotels.map((h: any) => (
                  <div
                    key={h.id || h._id}
                    className="bg-white rounded-2xl shadow-lg overflow-hidden border-2 border-amber-300/80 flex flex-col h-full hover:shadow-xl hover:-translate-y-0.5 transition-all"
                  >
                    <div className="relative h-44 bg-slate-100 overflow-hidden">
                      <img
                        src={h.imageUrl || (Array.isArray(h.imageUrls) && h.imageUrls[0]) || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80"}
                        alt={h.hotelName}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full shadow">
                        Top Rated
                      </span>
                      <span className="absolute top-3 right-3 bg-slate-900/85 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {Number(h.reviewsRating || h.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1">
                          {h.hotelName}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {h.location}
                        </p>
                        <p className="text-[11px] text-emerald-700 font-semibold mt-1.5">
                          {h.reviewsText || "Excellent"} • {h.reviewsCount || 0} reviews
                        </p>
                      </div>
                      <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-lg font-black text-slate-900">
                            ₹{Number(h.discountedPrice > 0 ? h.discountedPrice : h.pricePerNight || 0).toLocaleString("en-IN")}
                          </p>
                          <p className="text-[10px] text-slate-500">per night</p>
                        </div>
                        <Button
                          size="sm"
                          className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg"
                          onClick={() => router.push(`/book-hotel/${h.id || h._id}`)}
                        >
                          Book Now
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {otherHotels.length > 0 && (
            <section className="my-12">
              <div className="flex items-center justify-between gap-2 mb-5 bg-slate-950/60 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
                <h2 className="text-2xl font-bold text-white">More Popular Hotels</h2>
                <button
                  type="button"
                  onClick={() => router.push("/hotel")}
                  className="text-sm font-semibold text-blue-200 hover:text-white transition-colors"
                >
                  Explore all &rarr;
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {otherHotels.map((h: any) => (
                  <div
                    key={h.id || h._id}
                    className="bg-white rounded-2xl shadow-md overflow-hidden border border-slate-200 flex flex-col h-full hover:shadow-lg transition-all"
                  >
                    <div className="relative h-40 bg-slate-100 overflow-hidden">
                      <img
                        src={h.imageUrl || (Array.isArray(h.imageUrls) && h.imageUrls[0]) || "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=80"}
                        alt={h.hotelName}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 right-3 bg-slate-900/80 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {Number(h.reviewsRating || h.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1">
                          {h.hotelName}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {h.location} • {h.reviewsCount || 0} reviews
                        </p>
                      </div>
                      <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-lg font-black text-slate-900">
                            ₹{Number(h.discountedPrice > 0 ? h.discountedPrice : h.pricePerNight || 0).toLocaleString("en-IN")}
                          </p>
                          <p className="text-[10px] text-slate-500">per night</p>
                        </div>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
                          onClick={() => router.push(`/book-hotel/${h.id || h._id}`)}
                        >
                          Book Now
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {sortedFlights.length > 0 && (
            <section className="my-12">
              <div className="flex items-center justify-between gap-2 mb-5 bg-slate-950/60 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
                <h2 className="text-2xl font-bold text-white">Popular Flights</h2>
                <button
                  type="button"
                  onClick={() => router.push("/flight")}
                  className="text-sm font-semibold text-blue-200 hover:text-white transition-colors"
                >
                  View all flights &rarr;
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {sortedFlights.map((f: any) => (
                  <div
                    key={f.id || f._id}
                    className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 flex flex-col justify-between h-full hover:shadow-lg transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                          <Plane className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-bold text-slate-900 truncate">{f.flightName || f.airline}</span>
                          {f.flightNo && (
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                              {f.flightNo}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {Number(f.reviewsRating || f.rating || 0).toFixed(1)}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-lg text-slate-800 mt-3">
                        {f.from} <span className="text-blue-500 font-normal mx-1">➔</span> {f.to}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {f.departureTime} – {f.arrivalTime} • {f.duration || "Direct"} • {f.aircraft || "Jet"}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                        {f.availableSeats ?? 0} seats left
                      </p>
                    </div>
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <p className="text-xl font-black text-slate-900">
                        ₹{Number(f.price || 0).toLocaleString("en-IN")}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => router.push(`/flight-status?flightNumber=${f.flightNo || "AI-101"}`)}
                          className="text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-2 transition"
                        >
                          Status
                        </button>
                        <Button
                          size="sm"
                          className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg"
                          onClick={() => router.push(`/book-flight/${f.id || f._id}`)}
                        >
                          Book Now
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <PersonalizedRecommendations />

          <Home3DRoomShowcase />

          {Array.isArray(homeContent?.offers) && homeContent.offers.length > 0 && (
            <section className="my-16">
              <h2 className="text-2xl font-bold mb-8 text-white">Best Offers</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {homeContent.offers.map((offer: any, index: number) => (
                  <OfferCard key={index} {...offer} />
                ))}
              </div>
            </section>
          )}

          {Array.isArray(homeContent?.collections) && homeContent.collections.length > 0 && (
            <section className="my-16">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-white">
                  Handpicked Collections for You
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {homeContent.collections.map((collection: any, index: number) => (
                  <CollectionCard key={index} {...collection} />
                ))}
              </div>
            </section>
          )}

          {Array.isArray(homeContent?.wonders) && homeContent.wonders.length > 0 && (
            <section className="my-16">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-white">
                  Unlock Lesser-Known Wonders of India
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {homeContent.wonders.map((wonder: any, index: number) => (
                  <WonderCard key={index} {...wonder} />
                ))}
              </div>
            </section>
          )}

          <DownloadApp content={homeContent} />
        </div>
      </main>
    </div>
  );
}

const OfferCard = ({ title, description, imageUrl }: any) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <img src={imageUrl} alt={title} className="w-full h-48 object-cover" />
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-2">{title}</h3>
        <p className="text-gray-600 text-sm">{description}</p>
        <button className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
          Book Now
        </button>
      </div>
    </div>
  );
};

const CollectionCard = ({ title, imageUrl, tag }: any) => {
  return (
    <div className="relative group cursor-pointer overflow-hidden rounded-lg">
      <img
        src={imageUrl}
        alt={title}
        className="w-full h-64 object-cover transition-transform duration-300 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70">
        <div className="absolute top-4 left-4">
          <span className="bg-white text-black text-sm font-semibold px-2 py-1 rounded">
            {tag}
          </span>
        </div>
        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="text-white text-lg font-semibold">{title}</h3>
        </div>
      </div>
    </div>
  );
};
const DownloadApp = ({ content }: any) => {
  const appStoreBadge = content?.appStoreBadgeUrl || "https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg";
  const playStoreBadge = content?.playStoreBadgeUrl || "https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg";

  return (
    <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md max-w-7xl mx-auto my-8 sm:my-12 w-full">
      <div className="flex flex-col md:flex-row items-center justify-between">
        <div className="mb-6 md:mb-0">
          <h3 className="text-xl font-bold mb-2">Download App Now!</h3>
          <p className="text-gray-600 mb-4">
            Get India's #1 travel super app with best deals on flights
          </p>
          <div className="flex space-x-4">
            <img
              src={appStoreBadge}
              alt="App Store"
              className="h-10"
            />
            <img
              src={playStoreBadge}
              alt="Play Store"
              className="h-10"
            />
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <QrCode className="w-24 h-24" />
          <p className="text-sm text-gray-600">
            Scan QR code to download the app
          </p>
        </div>
      </div>
    </div>

  );
};

const WonderCard = ({ title, imageUrl }: any) => {
  return (
    <div className="relative group cursor-pointer overflow-hidden rounded-lg">
      <img
        src={imageUrl}
        alt={title}
        className="w-full h-64 object-cover transition-transform duration-300 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70">
        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="text-white text-lg font-semibold">{title}</h3>
        </div>
      </div>
    </div>
  );
};
function NavItem({ icon, text, active = false, onClick }: any) {
  return (
    <button
      className={`flex flex-col items-center p-2 rounded-lg transition-colors ${active ? "text-blue-500" : "text-gray-600 hover:text-blue-500"
        }`}
      onClick={onClick}
    >
      {icon}
      <span className="text-sm mt-1 whitespace-nowrap">{text}</span>
    </button>
  );
}

function SearchInput({
  icon,
  placeholder,
  value,
  onChange,
  subtitle,
  type = "text",
  min,
}: any) {
  return (
    <div className="border rounded-lg p-3 hover:border-blue-500 cursor-pointer h-full">
      <div className="flex items-center space-x-2">
        {icon}
        <div className="flex-1 min-w-0">
          <div className="text-sm text-gray-500 truncate">{placeholder}</div>
          <input
            type={type}
            value={value}
            min={min}
            onChange={onChange}
            className="font-semibold w-full bg-transparent outline-none"
            placeholder={placeholder}
          />
          <div className="text-xs text-gray-400 truncate">{subtitle}</div>
        </div>
      </div>
    </div>
  );
}
