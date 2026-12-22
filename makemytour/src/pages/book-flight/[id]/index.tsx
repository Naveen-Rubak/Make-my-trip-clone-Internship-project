import { useRouter } from "next/router";

import {
  Plane,
  Luggage,
  Clock,
  Calendar,
  MapPin,
  CreditCard,
  AlertCircle,
  ChevronRight,
  Star,
  Info,
  ArrowRight,
  Tag,
  Snowflake,
  TrendingUp,
  CheckCircle,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  getflight,
  getflightbyid,
  handleflightbooking,
  getPromotionalOffers,
  applyCouponCode,
  freezePrice,
  getDynamicPricing,
  getFreezeStatus,
  getUserPriceFreezes,
} from "@/api";
import { useDispatch, useSelector } from "react-redux";
import FlightSeatPicker from "@/components/FlightSeatPicker";
import ReviewsSection from "@/components/ReviewsSection";

interface Flight {
  id: string;
  _id?: string;
  flightName: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  availableSeats: number;
  flightNo?: string;
  aircraft?: string;
  airline?: string;
  duration?: string;
  departureTerminal?: string;
  arrivalTerminal?: string;
  cabinBaggage?: string;
  checkInBaggage?: string;
  taxes?: number;
  otherServices?: number;
  discounts?: number;
}

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Ticket } from "lucide-react";
import SignupDialog from "@/components/SignupDialog";
import Loader from "@/components/Loader";
import { setUser } from "@/store";

const BookFlightPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const todayIso = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const [travelDate, setTravelDate] = useState<string>(todayIso);
  const [travelDateError, setTravelDateError] = useState<string | null>(null);
  const [open, setopem] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    if (typeof router.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(router.query.date)) {
      if (router.query.date < todayIso) {
        setTravelDate(todayIso);
        setTravelDateError("Bookings for past dates are not allowed. Travel date has been reset to today.");
      } else {
        setTravelDate(router.query.date);
        setTravelDateError(null);
      }
    }
    if (typeof router.query.travelers === "string") {
      const n = parseInt(router.query.travelers, 10);
      if (!isNaN(n) && n >= 1) setQuantity(n);
    }
  }, [router.isReady, router.query.date, router.query.travelers]);
  const user = useSelector((state: any) => state.user.user);
  const dispatch = useDispatch();

  const [offers, setOffers] = useState<any[]>([]);
  const [couponCodeInput, setCouponCodeInput] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    finalAmount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponApplying, setCouponApplying] = useState<boolean>(false);

  const [priceFrozen, setPriceFrozen] = useState<any | null>(null);
  const [freezeLoading, setFreezeLoading] = useState<boolean>(false);

  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [dynamicPricingInfo, setDynamicPricingInfo] = useState<any | null>(null);

  const [selectedSeats, setSelectedSeats] = useState<Array<{ seatNo: string; tier: string; priceAddon: number }>>([]);
  const [bookingSuccess, setBookingSuccess] = useState<any | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        let targetFlight = id ? await getflightbyid(id as string) : null;
        let filteredData = targetFlight ? [targetFlight] : [];
        if (filteredData.length === 0) {
          const flightData = await getflight();
          filteredData = flightData.filter((f: any) => (f.id === id || f._id === id));
        }
        if (!isMounted) return;
        setFlights(filteredData);

        const offersData = await getPromotionalOffers();
        if (!isMounted) return;
        const uniqueOffers = (offersData || []).filter((o: any, idx: number, arr: any[]) => arr.findIndex((item: any) => item.code === o.code) === idx);
        setOffers(uniqueOffers);

        if (filteredData.length > 0) {
          const target = filteredData[0];
          const demandParam = (router.query.demand as string) || "AUTO";
          const seasonParam = (router.query.season as string) || "AUTO";
          const priceInfo = await getDynamicPricing(
            target.id || target._id,
            "FLIGHT",
            target.price || 5500,
            demandParam,
            seasonParam
          );
          if (!isMounted) return;
          setDynamicPricingInfo(priceInfo);

          let found: any = null;
          if (typeof window !== "undefined") {
            try {
              const savedList = JSON.parse(localStorage.getItem("user_price_freezes") || "[]");
              found = savedList.find(
                (fr: any) =>
                  fr.itemId === (target.id || target._id) ||
                  (Boolean(router.query.freezeId) && fr.freezeId === router.query.freezeId)
              );
            } catch (e) { }
          }

          const freezeIdParam = router.query.freezeId as string;
          if (freezeIdParam && !found) {
            try {
              const remoteFreeze = await getFreezeStatus(freezeIdParam);
              if (remoteFreeze && remoteFreeze.active) found = remoteFreeze;
            } catch (e) {}
          }

          const userId = user?.id || user?._id;
          if (userId && !found) {
            try {
              const remoteList = await getUserPriceFreezes(userId);
              const remoteMatch = (remoteList || []).find(
                (fr: any) => (fr.itemId === (target.id || target._id) || fr.itemId === target.flightNo) && fr.active
              );
              if (remoteMatch) found = remoteMatch;
            } catch (e) {}
          }

          if (found && isMounted) {
            setPriceFrozen(found);
          }
        }
      } catch (error) {
        console.error("Error fetching flight booking data:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    if (id) fetchData();
    return () => {
      isMounted = false;
    };
  }, [id, user?.id, user?._id, router.query.demand, router.query.season, router.query.freezeId]);

  if (loading) {
    return <Loader />;
  }

  if (flights.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Flight Not Found</h2>
          <p className="text-gray-600 mb-4">No flight data available for ID: {id}</p>
          <Button onClick={() => router.push("/")}>Return to Home</Button>
        </div>
      </div>
    );
  }

  const flight = flights[0];

  const rawId = String(flight.id || flight._id || '101').toUpperCase();
  const flightNo = flight.flightNo || (rawId.startsWith("FL-") ? rawId : `FL-${rawId.substring(0, 5)}`);
  const aircraft = flight.aircraft || "Airbus A320";
  const airline = flight.airline || flight.flightName;
  const duration = flight.duration || "3h 30m";
  const departureTerminal = flight.departureTerminal || `${flight.from} International Airport, Terminal T2`;
  const arrivalTerminal = flight.arrivalTerminal || `${flight.to} International Airport, Terminal T3`;
  const cabinBaggage = flight.cabinBaggage || "7 Kgs / Adult";
  const checkInBaggage = flight.checkInBaggage || "15 Kgs (1 piece only) / Adult";

  const unitPrice = priceFrozen
    ? priceFrozen.frozenPrice
    : (dynamicPricingInfo ? dynamicPricingInfo.finalPrice : (flight.price || 5500));

  const baseTotalPrice = unitPrice * quantity;
  const taxesPerTicket = flight.taxes || Math.round(unitPrice * 0.15);
  const otherServicesPerTicket = flight.otherServices || 150;
  const initialDiscounts = (flight.discounts || 200) * quantity;

  const totalTaxes = taxesPerTicket * quantity;
  const totalOtherServices = otherServicesPerTicket * quantity;
  const couponDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const totalDiscounts = initialDiscounts + couponDiscount;
  const seatAddonTotal = selectedSeats.reduce((sum, s) => sum + (s.priceAddon || 0), 0);
  const combinedSeatNo = selectedSeats.map((s) => s.seatNo).filter(Boolean).join(", ");
  const combinedSeatTier = selectedSeats.length === 1
    ? (selectedSeats[0].tier || "STANDARD")
    : selectedSeats.length > 1
    ? "MULTI_SEAT"
    : "";
  const effectivePerTicketSeatAddon = quantity > 0 ? seatAddonTotal / quantity : 0;

  const grandTotal = Math.max(0, baseTotalPrice + seatAddonTotal + totalTaxes + totalOtherServices - totalDiscounts);

  const formatDate = (dateString: string, referenceDepTime?: string): string => {
    if (!dateString) return "N/A";
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      return date.toLocaleString("en-US", options);
    }
    const timeMatch = String(dateString).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1], 10);
      const minutes = parseInt(timeMatch[2], 10);
      const ampm = timeMatch[3] ? timeMatch[3].toUpperCase() : null;
      if (ampm === "PM" && hours < 12) hours += 12;
      if (ampm === "AM" && hours === 12) hours = 0;

      let base = new Date();
      if (travelDate && /^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
        const [y, m, d] = travelDate.split("-").map(Number);
        base = new Date(y, m - 1, d);
      }
      base.setHours(hours, minutes, 0, 0);

      if (referenceDepTime) {
        const depMatch = String(referenceDepTime).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
        if (depMatch) {
          let dh = parseInt(depMatch[1], 10);
          const dm = parseInt(depMatch[2], 10);
          const da = depMatch[3] ? depMatch[3].toUpperCase() : null;
          if (da === "PM" && dh < 12) dh += 12;
          if (da === "AM" && dh === 12) dh = 0;
          if (hours * 60 + minutes < dh * 60 + dm) {
            base.setDate(base.getDate() + 1);
          }
        }
      }
      return base.toLocaleString("en-US", options);
    }
    return dateString;
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    const value = Number.parseInt(e.target.value);
    setQuantity(
      isNaN(value) ? 1 : Math.max(1, Math.min(value, flight.availableSeats || 1))
    );
  };

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || couponCodeInput).trim();
    if (!code) return;
    setCouponApplying(true);
    setCouponError(null);

    const bookingSubtotal = baseTotalPrice;
    try {
      const res = await applyCouponCode(code, bookingSubtotal);
      if (res && res.success) {
        setAppliedCoupon({
          code: res.code,
          discountAmount: res.discountAmount,
          finalAmount: res.finalAmount,
          message: res.message,
        });
        setCouponCodeInput(res.code);
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(res?.message || "Invalid coupon code.");
      }
    } catch (err: any) {
      setAppliedCoupon(null);
      const errText = err?.response?.data?.message || err?.message || "Invalid coupon code for this booking.";
      setCouponError(errText);
    } finally {
      setCouponApplying(false);
    }
  };

  const handleFreezePrice = async () => {
    setFreezeLoading(true);
    try {
      const userId = user?.id || user?._id || "";
      const res = await freezePrice(
        flight.id || flight._id || "FL-101",
        `${flight.flightName} (${flight.from} to ${flight.to})`,
        unitPrice,
        24,
        userId
      );
      if (res) {
        setPriceFrozen(res);
        if (typeof window !== "undefined") {
          try {
            const savedList = JSON.parse(localStorage.getItem("user_price_freezes") || "[]");
            const filtered = savedList.filter((f: any) => f.freezeId !== res.freezeId);
            localStorage.setItem("user_price_freezes", JSON.stringify([res, ...filtered]));
          } catch (e) { }
        }
      }
    } catch (err: any) {
      console.error("Failed to lock price:", err);
      alert(err?.message || "Fare lock failed: Backend service is currently unavailable.");
    } finally {
      setFreezeLoading(false);
    }
  };

  const handlebooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBooking) return;
    if (travelDate && /^\d{4}-\d{2}-\d{2}$/.test(travelDate) && travelDate < todayIso) {
      setTravelDateError("Cannot book flights on past dates. Please select today or a future date.");
      alert("Cannot book flights on past dates. Please select today or a future date.");
      return;
    }
    const userId = user?.id || user?._id;
    if (!userId) {
      alert("Please log in to complete your flight booking.");
      setopem(true);
      return;
    }
    const flightId = flight?.id || flight?._id;
    if (!flightId) {
      alert("Invalid flight selected for booking.");
      return;
    }
    setIsBooking(true);
    setBookingError(null);
    try {
      const data = await handleflightbooking(
        userId,
        flightId,
        quantity,
        grandTotal,
        priceFrozen?.freezeId || "",
        combinedSeatNo,
        combinedSeatTier,
        effectivePerTicketSeatAddon,
        travelDate
      );
      if (!data) {
        throw new Error("Booking response was empty. Please check your bookings in profile.");
      }
      const updateuser = {
        ...user,
        bookings: [...(user?.bookings || []).filter(Boolean), data],
      };
      dispatch(setUser(updateuser));
      setopem(false);
      setBookingSuccess({
        bookingId: data.bookingId || data.id || "BK-FL-CONFIRMED",
        flightName: flight.flightName || airline,
        flightNo,
        from: flight.from,
        to: flight.to,
        travelDate,
        departureTime: formatDate(flight.departureTime),
        arrivalTime: formatDate(flight.arrivalTime, flight.departureTime),
        seats: quantity,
        seatNo: data.seatNo || combinedSeatNo,
        totalPrice: data.totalPrice || grandTotal,
      });
      setQuantity(1);
    } catch (error: any) {
      console.error("Booking failed:", error);
      setBookingError(error?.message || "Booking failed: Backend service is currently unavailable. Please try again later.");
    } finally {
      setIsBooking(false);
    }
  };

  const BookingContent = () => (
    <DialogContent className="sm:max-w-[600px] bg-white">
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold flex items-center">
          <Plane className="w-6 h-6 mr-2 text-blue-600" />
          Flight Booking Details
        </DialogTitle>
      </DialogHeader>
      <div className="grid gap-6 mt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="flightName" className="flex items-center">
              <Plane className="w-4 h-4 mr-2" />
              Flight Name
            </Label>
            <Input id="flightName" value={flight.flightName} readOnly />
          </div>
          <div className="space-y-2">
            <Label htmlFor="from" className="flex items-center">
              <MapPin className="w-4 h-4 mr-2" />
              From
            </Label>
            <Input id="from" value={flight.from} readOnly />
          </div>
          <div className="space-y-2">
            <Label htmlFor="to" className="flex items-center">
              <MapPin className="w-4 h-4 mr-2" />
              To
            </Label>
            <Input id="to" value={flight.to} readOnly />
          </div>
          <div className="space-y-2">
            <Label htmlFor="departureTime" className="flex items-center">
              <Calendar className="w-4 h-4 mr-2" />
              Departure Time
            </Label>
            <Input
              id="departureTime"
              value={formatDate(flight.departureTime)}
              readOnly
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="arrivalTime" className="flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Arrival Time
            </Label>
            <Input
              id="arrivalTime"
              value={formatDate(flight.arrivalTime)}
              readOnly
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quantity" className="flex items-center">
              <Ticket className="w-4 h-4 mr-2" />
              Number of Tickets
            </Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max={flight.availableSeats}
              value={quantity}
              onChange={handleQuantityChange}
            />
          </div>
        </div>

        <div className="bg-gray-100 rounded-lg p-4">
          <h3 className="text-lg font-bold mb-4 flex items-center">
            <CreditCard className="w-5 h-5 mr-2" />
            Fare Summary
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Base Fare</span>
              <span className="font-medium">₹ {baseTotalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Taxes and Surcharges</span>
              <span className="font-medium">₹ {totalTaxes.toLocaleString()}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between items-center text-emerald-700 font-semibold">
                <span>Bank Coupon ('{appliedCoupon.code}')</span>
                <span>- ₹ {appliedCoupon.discountAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="border-t pt-2 mt-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-lg">Total Amount</span>
                <span className="font-bold text-lg text-emerald-700">
                  ₹ {grandTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Button
        className="w-full mt-4 bg-red-600 hover:bg-red-700"
        onClick={handlebooking}
        disabled={isBooking}
      >
        {isBooking ? "Processing Booking..." : "Proceed to Payment"}
      </Button>
    </DialogContent>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fa]">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 pb-28 sm:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                <div>
                  <div className="flex items-center flex-wrap gap-4 mb-2">
                    <h2 className="text-lg font-bold flex items-center">
                      <span>{flight.from}</span>
                      <ArrowRight className="w-5 h-5 mx-2" />
                      <span>{flight.to}</span>
                    </h2>
                    <span className="bg-green-100 text-green-600 text-xs px-3 py-1 rounded-full font-medium">
                      CANCELLATION FEES APPLY
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                    <span className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1.5 text-blue-600" />
                      <span>{formatDate(flight.departureTime)}</span>
                    </span>
                    <span className="hidden sm:inline">•</span>
                    <span className="flex items-center">
                      <Clock className="w-4 h-4 mr-1.5" />
                      <span>Non Stop - {duration}</span>
                    </span>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1">
                      <span>Travel Date:</span>
                      <input
                        type="date"
                        min={todayIso}
                        value={travelDate}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (next && next < todayIso) {
                            setTravelDateError("Past dates cannot be booked. Reset to today.");
                            setTravelDate(todayIso);
                          } else {
                            setTravelDateError(null);
                            setTravelDate(next);
                          }
                        }}
                        className="bg-transparent outline-none font-bold text-blue-900 cursor-pointer"
                      />
                    </label>
                  </div>
                  {travelDateError && (
                    <p className="mt-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
                      {travelDateError}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleFreezePrice}
                    disabled={freezeLoading}
                    variant="outline"
                    className="border-cyan-500 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 text-xs font-bold flex items-center gap-1"
                  >
                    <Snowflake className="w-4 h-4 text-cyan-600" />
                    {priceFrozen ? "Fare Locked 24h" : "Lock Fare 24h"}
                  </Button>
                  <Button
                    onClick={() => setShowHistoryModal(true)}
                    variant="outline"
                    className="border-indigo-300 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold flex items-center gap-1"
                  >
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    Price Trend
                  </Button>
                </div>
              </div>

              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Plane className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="font-semibold">{flight.flightName}{airline && airline !== flight.flightName ? ` (${airline})` : ""}</div>
                  <div className="text-sm text-gray-600">
                    {flightNo} • {aircraft}
                  </div>
                </div>
                <div className="ml-auto text-sm">
                  <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full font-medium">
                    Economy
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap md:flex-nowrap justify-between items-start gap-6 border-t pt-6">
                <div>
                  <div className="text-xl font-bold">
                    {formatDate(flight.departureTime)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1 flex items-start">
                    <MapPin className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
                    {departureTerminal}
                  </div>
                </div>
                <div className="text-center flex-shrink-0">
                  <div className="text-sm text-gray-600 mb-1">{duration}</div>
                  <div className="w-32 h-0.5 bg-gray-300 relative my-2">
                    <div className="absolute -top-2 right-0 w-4 h-4 rounded-full bg-gray-300 flex items-center justify-center">
                      <Plane className="w-3 h-3 text-gray-600" />
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">Non-stop</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold">
                    {formatDate(flight.arrivalTime)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1 flex items-start justify-end">
                    <MapPin className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
                    {arrivalTerminal}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 mt-6 text-sm text-gray-600 border-t pt-4">
                <div className="flex items-center">
                  <Luggage className="w-5 h-5 mr-2 text-gray-500" />
                  <span>Cabin Baggage: {cabinBaggage}</span>
                </div>
                <div className="flex items-center">
                  <Luggage className="w-5 h-5 mr-2 text-gray-500" />
                  <span>Check-in Baggage: {checkInBaggage}</span>
                </div>
              </div>
            </div>

            <FlightSeatPicker
              flightId={flight.id || flight._id || "101"}
              userId={user?.id || user?._id || ""}
              userEmail={user?.email || ""}
              onSeatsChange={(seats) => {
                setSelectedSeats(seats);
                if (seats.length > 0) {
                  setQuantity(seats.length);
                }
              }}
              selectedSeatNo={combinedSeatNo}
            />

            {priceFrozen && (
              <div className="bg-gradient-to-r from-blue-900 to-indigo-950 text-white p-4 rounded-xl shadow-md border border-cyan-500/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Snowflake className="w-6 h-6 text-cyan-400 animate-spin" />
                  <div>
                    <h3 className="font-extrabold text-sm text-cyan-300">Fare Locked at ₹{priceFrozen.frozenPrice.toLocaleString()}</h3>
                    <p className="text-xs text-slate-300">Protected against future surge hikes for 24 hours.</p>
                  </div>
                </div>
                <span className="text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full font-mono font-bold">
                  FARE LOCKED
                </span>
              </div>
            )}

            <ReviewsSection
              targetId={flight.id || flight._id || (id as string)}
              targetType="FLIGHT"
              targetTitle={flight.flightName || "Flight Route"}
              currentUser={user}
            />
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-24 space-y-6">
              <h2 className="text-lg font-bold flex items-center border-b pb-3">
                <CreditCard className="w-5 h-5 mr-2 text-gray-600" />
                Fare Summary
              </h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Base Fare ({quantity} Ticket{quantity > 1 ? 's' : ''})</span>
                  <span className="font-medium">₹ {baseTotalPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Taxes and Surcharges</span>
                  <span className="font-medium">₹ {totalTaxes.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Other Services</span>
                  <span className="font-medium">₹ {totalOtherServices.toLocaleString()}</span>
                </div>
                {selectedSeats.length > 0 && (
                  <div className="flex justify-between items-center bg-cyan-50 p-2 rounded-lg border border-cyan-200 text-xs font-bold text-cyan-900">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                      Seat{selectedSeats.length > 1 ? "s" : ""} {combinedSeatNo} Fee
                    </span>
                    <span className="text-cyan-800 font-extrabold">
                      {seatAddonTotal > 0 ? `+ ₹ ${seatAddonTotal.toLocaleString()}` : "Included (₹0)"}
                    </span>
                  </div>
                )}
                {initialDiscounts > 0 && (
                  <div className="flex justify-between items-center text-green-600">
                    <span className="font-medium">Promotional Discount</span>
                    <span className="font-medium">- ₹ {initialDiscounts.toLocaleString()}</span>
                  </div>
                )}
                {appliedCoupon && (
                  <div className="flex justify-between items-center text-emerald-600 font-bold">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span>- ₹ {appliedCoupon.discountAmount.toLocaleString()}</span>
                  </div>
                )}
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-lg">Total Amount</span>
                    <span className="font-bold text-lg text-emerald-700">
                      ₹ {grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  <span>Bank Offers & Coupon Code</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter code (HDFC10, SBISAVE)"
                    value={couponCodeInput}
                    onChange={(e) => {
                      setCouponCodeInput(e.target.value);
                      setCouponError(null);
                    }}
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono uppercase bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <Button
                    onClick={() => handleApplyCoupon()}
                    disabled={couponApplying}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 h-auto"
                  >
                    {couponApplying ? "Applying..." : "Apply"}
                  </Button>
                </div>

                {appliedCoupon && (
                  <div className="p-2.5 bg-emerald-100 border border-emerald-300 rounded-lg text-xs text-emerald-900 space-y-0.5">
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Code '{appliedCoupon.code}' Applied!
                      </span>
                      <span>-₹{appliedCoupon.discountAmount}</span>
                    </div>
                  </div>
                )}

                {couponError && (
                  <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-800 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                    <span>{couponError}</span>
                  </div>
                )}

                <div className="space-y-2.5 pt-1 border-t border-slate-200">
                  <p className="text-[11px] font-bold text-slate-700">Available Coupons & Bank Deals:</p>
                  {offers.map((offer) => (
                    <div
                      key={offer.id || offer.code}
                      className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs hover:border-emerald-500 transition-all shadow-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 text-[11px]">{offer.bankName || offer.title}</span>
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-[10px] px-1.5 py-0.5 rounded">
                            {offer.discountPercentage ? `${offer.discountPercentage}% OFF` : (offer.badgeText || "OFFER")}
                          </span>
                          <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 font-bold">
                            {offer.code}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-600 font-medium">
                          {offer.title}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {offer.maxDiscountAmount ? `Save up to ₹${offer.maxDiscountAmount.toLocaleString()}` : ""}
                          {offer.minBookingAmount ? ` • Min. booking ₹${offer.minBookingAmount.toLocaleString()}` : ""}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleApplyCoupon(offer.code)}
                        variant="outline"
                        className="text-[11px] font-bold border-emerald-500 hover:bg-emerald-50 text-emerald-700 px-3 py-1 h-auto flex-shrink-0"
                      >
                        Apply
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <Dialog open={open} onOpenChange={setopem}>
                <DialogTrigger asChild>
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white py-6 text-base font-bold shadow-md">
                    Proceed to Booking
                  </Button>
                </DialogTrigger>
                {user ? (
                  <BookingContent />
                ) : (
                  <DialogContent className="bg-white">
                    <DialogHeader>
                      <DialogTitle>Login Required</DialogTitle>
                    </DialogHeader>
                    <p>Please log in to continue with your flight booking.</p>
                    <SignupDialog
                      trigger={
                        <Button className="w-full">Log In / Sign Up</Button>
                      }
                    />
                  </DialogContent>
                )}
              </Dialog>
            </div>
          </div>

        </div>
      </div>

      {showHistoryModal && dynamicPricingInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Flight Fare History & Trend</h3>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              7-Day historical fare trend for {flight.flightName} ({flight.from} to {flight.to}).
            </p>

            <div className="bg-slate-900 rounded-xl p-4 text-white space-y-3">
              {Array.isArray(dynamicPricingInfo?.priceHistory) && dynamicPricingInfo.priceHistory.length > 0 ? (
                <div className="h-36 w-full flex items-end justify-between gap-2 pt-4">
                  {(() => {
                    const prices = dynamicPricingInfo.priceHistory.map((p: any) => Number(p.price) || 0);
                    const maxP = Math.max(...prices, 1);
                    const minP = Math.min(...prices, 1);
                    const divisor = (maxP - minP * 0.8) || 1;
                    return dynamicPricingInfo.priceHistory.map((point: any, idx: number) => {
                      const heightPercent = maxP === minP
                        ? 60
                        : Math.max(20, Math.min(100, Math.round(((point.price - minP * 0.8) / divisor) * 100)));
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[9px] text-slate-300 font-mono">₹{point.price}</span>
                          <div className="w-full bg-slate-800 rounded-t h-24 flex items-end p-0.5">
                            <div
                              style={{ height: `${heightPercent}%` }}
                              className={`w-full rounded-t transition-all duration-300 ${point.isCurrent ? "bg-emerald-400" : "bg-indigo-500"}`}
                            />
                          </div>
                          <span className="text-[9px] text-slate-400">{point.dayLabel}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center">No trend history available.</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setShowHistoryModal(false)} className="bg-slate-900 text-xs">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {bookingError && !bookingSuccess && (
        <div className="fixed bottom-6 right-6 z-[110] max-w-sm bg-rose-600 text-white rounded-2xl shadow-2xl p-4 flex items-start gap-3 animate-in slide-in-from-bottom-4 duration-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs flex-1">
            <p className="font-bold text-sm">Booking Error</p>
            <p className="opacity-95 mt-0.5">{bookingError}</p>
          </div>
          <button
            type="button"
            onClick={() => setBookingError(null)}
            className="p-1 hover:bg-white/20 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {bookingSuccess && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <style>{`
            @keyframes flyAcross {
              0% { transform: translateX(-120%) rotate(0deg); opacity: 0; }
              20% { opacity: 1; }
              80% { opacity: 1; }
              100% { transform: translateX(120%) rotate(0deg); opacity: 0; }
            }
            @keyframes confettiFall {
              0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
              100% { transform: translateY(220px) rotate(540deg); opacity: 0; }
            }
            @keyframes popIn {
              0% { transform: scale(0.5); opacity: 0; }
              65% { transform: scale(1.12); opacity: 1; }
              100% { transform: scale(1); opacity: 1; }
            }
          `}</style>
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-emerald-200">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden">
              {[
                { left: "8%", color: "bg-emerald-400", delay: "0s", dur: "2.2s" },
                { left: "18%", color: "bg-amber-400", delay: "0.15s", dur: "2.5s" },
                { left: "29%", color: "bg-blue-400", delay: "0.05s", dur: "2.1s" },
                { left: "41%", color: "bg-pink-400", delay: "0.25s", dur: "2.6s" },
                { left: "52%", color: "bg-emerald-500", delay: "0.1s", dur: "2.3s" },
                { left: "63%", color: "bg-indigo-400", delay: "0.3s", dur: "2.4s" },
                { left: "74%", color: "bg-amber-300", delay: "0.2s", dur: "2.0s" },
                { left: "85%", color: "bg-cyan-400", delay: "0.08s", dur: "2.5s" },
                { left: "92%", color: "bg-rose-400", delay: "0.22s", dur: "2.2s" },
              ].map((p, i) => (
                <span
                  key={i}
                  className={`absolute top-0 w-2.5 h-2.5 rounded-sm ${p.color}`}
                  style={{
                    left: p.left,
                    animation: `confettiFall ${p.dur} ease-in ${p.delay} infinite`,
                  }}
                />
              ))}
            </div>

            <div className="relative bg-gradient-to-br from-emerald-500 via-teal-600 to-blue-600 p-7 text-center text-white">
              <div
                className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md border-4 border-white/60 mx-auto flex items-center justify-center shadow-xl"
                style={{ animation: "popIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards" }}
              >
                <CheckCircle className="w-11 h-11 text-white" />
              </div>
              <h2 className="text-2xl font-black mt-4 tracking-tight">
                Booking Confirmed!
              </h2>
              <p className="text-emerald-50 text-xs mt-1">
                Your flight ticket is booked and saved to your dashboard.
              </p>

              <div className="mt-4 relative h-8 overflow-hidden rounded-full bg-white/15 border border-white/25 flex items-center justify-between px-4 text-[11px] font-bold">
                <span>{bookingSuccess.from}</span>
                <div className="flex-1 mx-3 relative h-0.5 border-t border-dashed border-white/60 overflow-visible">
                  <Plane
                    className="w-4 h-4 text-white absolute -top-2 left-1/2 -ml-2"
                    style={{ animation: "flyAcross 2.4s ease-in-out infinite" }}
                  />
                </div>
                <span>{bookingSuccess.to}</span>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Booking ID</span>
                  <span className="font-mono font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {bookingSuccess.bookingId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Flight</span>
                  <span className="font-bold text-slate-900">
                    {bookingSuccess.flightName} ({bookingSuccess.flightNo})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Travel Date</span>
                  <span className="font-bold text-slate-900">{bookingSuccess.travelDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Departure</span>
                  <span className="font-semibold text-slate-800">{bookingSuccess.departureTime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Passengers / Seat</span>
                  <span className="font-semibold text-slate-800">
                    {bookingSuccess.seats} ticket{bookingSuccess.seats > 1 ? "s" : ""}
                    {bookingSuccess.seatNo ? ` • Seat ${bookingSuccess.seatNo}` : ""}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-700 font-bold">Total Paid</span>
                  <span className="text-lg font-black text-emerald-700">
                    ₹{Number(bookingSuccess.totalPrice || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setBookingSuccess(null);
                    router.push("/");
                  }}
                  className="font-bold rounded-xl"
                >
                  Book Another
                </Button>
                <Button
                  onClick={() => {
                    setBookingSuccess(null);
                    router.push("/profile");
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md"
                >
                  View My Bookings
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export async function getServerSideProps(context: any) {
  return { props: {} };
}

export default BookFlightPage;
