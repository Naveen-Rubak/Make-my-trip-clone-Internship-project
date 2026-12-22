package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.exceptions.FlightNotFoundException;
import com.makemytrip.makemytrip.exceptions.HotelNotFoundException;
import com.makemytrip.makemytrip.exceptions.InsufficientCapacityException;
import com.makemytrip.makemytrip.exceptions.PriceFreezeExpiredException;
import com.makemytrip.makemytrip.exceptions.UserNotFoundException;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.PriceFreeze;
import com.makemytrip.makemytrip.models.Users;
import com.makemytrip.makemytrip.models.Users.Booking;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.PriceFreezeRepository;
import com.makemytrip.makemytrip.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class BookingService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FlightRepository flightRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired(required = false)
    private PriceFreezeRepository priceFreezeRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired(required = false)
    private SelectionService selectionService;

    public Booking bookFlight(String userId, String flightId, int seats, double price) {
        return bookFlight(userId, flightId, seats, price, null, null, null, 0.0);
    }

    public Booking bookFlight(String userId, String flightId, int seats, double price, String freezeId) {
        return bookFlight(userId, flightId, seats, price, freezeId, null, null, 0.0);
    }

    public Booking bookFlight(String userId, String flightId, int seats, double price, String freezeId,
                              String seatNo, String seatTier, double seatAddon) {
        return bookFlight(userId, flightId, seats, price, freezeId, seatNo, seatTier, seatAddon, null);
    }

    private String resolveAndValidateTravelDate(String travelDate) {
        if (travelDate == null || travelDate.trim().isEmpty()) {
            return LocalDate.now().toString();
        }
        String trimmed = travelDate.trim();
        LocalDate parsed;
        try {
            parsed = LocalDate.parse(trimmed);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid travel date format '" + trimmed + "'. Expected YYYY-MM-DD.");
        }
        if (parsed.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Cannot book for a past date ('" + trimmed + "'). Please select today or a future date.");
        }
        return parsed.toString();
    }

    public Booking bookFlight(String userId, String flightId, int seats, double price, String freezeId,
                              String seatNo, String seatTier, double seatAddon, String travelDate) {
        if (seats <= 0) {
            throw new IllegalArgumentException("Invalid ticket quantity requested: " + seats + ". Must be at least 1.");
        }
        String validatedTravelDate = resolveAndValidateTravelDate(travelDate);

        Users user = userRepository.findById(userId)
            .orElseThrow(() -> new UserNotFoundException("User with ID '" + userId + "' not found"));

        Flight flight = flightRepository.findById(flightId)
            .orElseThrow(() -> new FlightNotFoundException("Flight with ID '" + flightId + "' not found"));

        if (flight.getAvailableSeats() < seats) {
            throw new InsufficientCapacityException("Not enough seats available. Requested: " + seats + ", Available: " + flight.getAvailableSeats());
        }

        if (seatNo != null && !seatNo.trim().isEmpty() && selectionService != null) {
            for (String individualSeat : seatNo.split(",")) {
                String cleanSeat = individualSeat.trim();
                if (!cleanSeat.isEmpty()) {
                    selectionService.reserveSeat(flightId, cleanSeat, userId);
                }
            }
        }

        double unitPrice = flight.getPrice();
        if (freezeId != null && !freezeId.trim().isEmpty() && priceFreezeRepository != null) {
            Optional<PriceFreeze> freezeOpt = priceFreezeRepository.findById(freezeId.trim());
            if (freezeOpt.isPresent()) {
                PriceFreeze freeze = freezeOpt.get();
                boolean ownerMatches = freeze.getUserId() == null || freeze.getUserId().trim().isEmpty() || userId.equals(freeze.getUserId().trim());
                if (!ownerMatches) {
                    throw new IllegalArgumentException("Price freeze '" + freezeId + "' belongs to a different user.");
                }
                if (!freeze.isActive() || (freeze.getExpiresAt() != null && LocalDateTime.now().isAfter(freeze.getExpiresAt()))) {
                    throw new PriceFreezeExpiredException("Price freeze '" + freezeId + "' has expired or already been used.");
                }
                if (flightId.equals(freeze.getItemId())) {
                    unitPrice = freeze.getFrozenPrice();
                    freeze.setActive(false);
                    priceFreezeRepository.save(freeze);
                }
            }
        }

        double authoritativeTotal = (unitPrice * seats) + (seatAddon * seats);

        if (price <= 0 || price < (authoritativeTotal * 0.5)) {
            price = authoritativeTotal;
        }

        flight.setAvailableSeats(flight.getAvailableSeats() - seats);
        flightRepository.save(flight);

        String uniqueBookingId = "BK-FL-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Booking booking = new Booking();
        booking.setType("Flight");
        booking.setBookingId(uniqueBookingId);
        String bookingDate = validatedTravelDate;
        booking.setDate(bookingDate);
        booking.setBookingTimestamp(LocalDateTime.now().toString());
        booking.setQuantity(seats);
        booking.setTotalPrice(price);
        booking.setTargetId(flightId);
        booking.setStatus("CONFIRMED");

        if (seatNo != null && !seatNo.trim().isEmpty()) {
            booking.setSeatNo(seatNo.trim());
            booking.setSeatTier(seatTier != null && !seatTier.trim().isEmpty() ? seatTier.trim() : "STANDARD");
            booking.setSeatAddon(seatAddon);
        }

        user.getBookings().add(booking);
        userRepository.save(user);

        String seatMsg = booking.getSeatNo() != null ? " (Seat: " + booking.getSeatNo() + ")" : "";
        notificationService.createNotification(
            userId,
            "Flight Booking Confirmed!",
            "Confirmed " + seats + " seat(s)" + seatMsg + " on " + flight.getFlightName() + " (" + flight.getFrom() + " to " + flight.getTo() + "). Total: ₹" + price,
            "flight"
        );

        return booking;
    }

    public Booking bookhotel(String userId, String hotelId, int rooms, double price) {
        return bookhotel(userId, hotelId, rooms, price, null, null, 0.0);
    }

    public Booking bookhotel(String userId, String hotelId, int rooms, double price, String freezeId) {
        return bookhotel(userId, hotelId, rooms, price, freezeId, null, 0.0);
    }

    public Booking bookhotel(String userId, String hotelId, int rooms, double price, String freezeId,
                             String roomTypeName, double roomUpgradeAddon) {
        return bookhotel(userId, hotelId, rooms, price, freezeId, roomTypeName, roomUpgradeAddon, null);
    }

    public Booking bookhotel(String userId, String hotelId, int rooms, double price, String freezeId,
                             String roomTypeName, double roomUpgradeAddon, String travelDate) {
        if (rooms <= 0) {
            throw new IllegalArgumentException("Invalid room quantity requested: " + rooms + ". Must be at least 1.");
        }
        String validatedTravelDate = resolveAndValidateTravelDate(travelDate);

        Users user = userRepository.findById(userId)
            .orElseThrow(() -> new UserNotFoundException("User with ID '" + userId + "' not found"));

        Hotel hotel = hotelRepository.findById(hotelId)
            .orElseThrow(() -> new HotelNotFoundException("Hotel with ID '" + hotelId + "' not found"));

        if (hotel.getAvailableRooms() < rooms) {
            throw new InsufficientCapacityException("Not enough rooms available. Requested: " + rooms + ", Available: " + hotel.getAvailableRooms());
        }

        if (roomTypeName != null && !roomTypeName.trim().isEmpty() && selectionService != null) {
            selectionService.reserveRoomOption(hotelId, roomTypeName.trim(), rooms);
        }

        double unitPrice = hotel.getPricePerNight();
        if (freezeId != null && !freezeId.trim().isEmpty() && priceFreezeRepository != null) {
            Optional<PriceFreeze> freezeOpt = priceFreezeRepository.findById(freezeId.trim());
            if (freezeOpt.isPresent()) {
                PriceFreeze freeze = freezeOpt.get();
                boolean ownerMatches = freeze.getUserId() == null || freeze.getUserId().trim().isEmpty() || userId.equals(freeze.getUserId().trim());
                if (!ownerMatches) {
                    throw new IllegalArgumentException("Price freeze '" + freezeId + "' belongs to a different user.");
                }
                if (!freeze.isActive() || (freeze.getExpiresAt() != null && LocalDateTime.now().isAfter(freeze.getExpiresAt()))) {
                    throw new PriceFreezeExpiredException("Price freeze '" + freezeId + "' has expired or already been used.");
                }
                if (hotelId.equals(freeze.getItemId())) {
                    unitPrice = freeze.getFrozenPrice();
                    freeze.setActive(false);
                    priceFreezeRepository.save(freeze);
                }
            }
        }

        double authoritativeTotal = (unitPrice * rooms) + (roomUpgradeAddon * rooms);
        if (price <= 0 || price < (authoritativeTotal * 0.5)) {
            price = authoritativeTotal;
        }

        hotel.setAvailableRooms(hotel.getAvailableRooms() - rooms);
        hotelRepository.save(hotel);

        String uniqueBookingId = "BK-HT-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Booking booking = new Booking();
        booking.setType("Hotel");
        booking.setBookingId(uniqueBookingId);
        String bookingDate = validatedTravelDate;
        booking.setDate(bookingDate);
        booking.setBookingTimestamp(LocalDateTime.now().toString());
        booking.setQuantity(rooms);
        booking.setTotalPrice(price);
        booking.setTargetId(hotelId);
        booking.setStatus("CONFIRMED");

        if (roomTypeName != null && !roomTypeName.trim().isEmpty()) {
            booking.setRoomTypeName(roomTypeName.trim());
            booking.setRoomUpgradeAddon(roomUpgradeAddon);
        }

        user.getBookings().add(booking);
        userRepository.save(user);

        String roomMsg = booking.getRoomTypeName() != null ? " (" + booking.getRoomTypeName() + ")" : "";
        notificationService.createNotification(
            userId,
            "Hotel Booking Confirmed!",
            "Confirmed " + rooms + " room(s)" + roomMsg + " at " + hotel.getHotelName() + " (" + hotel.getLocation() + "). Total: ₹" + price,
            "hotel"
        );

        return booking;
    }

    public java.util.List<Booking> getUserBookings(String userId) {
        Users user = userRepository.findById(userId)
            .orElseThrow(() -> new UserNotFoundException("User with ID '" + userId + "' not found"));
        return user.getBookings() != null ? user.getBookings() : java.util.Collections.emptyList();
    }
}

