import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useMemo, useState } from "react";
import {
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  StatusBar as NativeStatusBar,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";
import RefreshableScrollView from "../components/RefreshableScrollView";
import { useCart } from "../context/CartContext";

const { width } = Dimensions.get("window");

const timeSlots = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
  "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
  "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM",
  "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM",
  "9:00 PM", "9:30 PM", "10:00 PM", "10:30 PM",
];

const BOOKED_SLOTS_PER_DAY = 2;

type Step = 1 | 3 | 4;
type PaymentMethod = "cash" | "card";
type SavedCard = {
  id: string;
  holderName: string;
  last4: string;
  expiry: string;
};

function formatExpiryInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function formatCardNumberInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  const chunks = digits.match(/.{1,4}/g);
  return chunks ? chunks.join(" ") : "";
}

function getSlotDateTime(dateString: string, slot: string) {
  const [time, ampm] = slot.split(" ");
  let [h, m] = time.split(":").map(Number);

  if (ampm === "PM" && h !== 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;

  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, h, m, 0, 0);
}

function createRandomBookedSlots(dateString: string, todayString: string): string[] {
  const now = new Date();
  const sameDay = dateString === todayString;

  const validSlots = timeSlots.filter((slot) => {
    if (!sameDay) return true;
    return getSlotDateTime(dateString, slot).getTime() >= now.getTime();
  });

  const shuffled = [...validSlots].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(BOOKED_SLOTS_PER_DAY, shuffled.length));
}

export default function CartPage() {
  const router = useRouter();
  const { cart: cartSelection, clearCart: clearCartSelection } = useCart();
  const today = new Date().toISOString().split("T")[0];

  const [step, setStep] = useState<Step>(1);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(today);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [referenceNumber] = useState<number>(() =>
    Math.floor(100000000 + Math.random() * 900000000)
  );
  const [bookedSlotsByDate, setBookedSlotsByDate] = useState<Record<string, string[]>>(() => ({
    [today]: createRandomBookedSlots(today, today),
  }));

  const refreshAvailability = () => {
    setRefreshing(true);
    const refreshDate = selectedDate ?? today;
    setBookedSlotsByDate((previous) => ({
      ...previous,
      [refreshDate]: createRandomBookedSlots(refreshDate, today),
    }));
    setSelectedTime(null);
    setTimeout(() => setRefreshing(false), 650);
  };

  const [savedCards, setSavedCards] = useState<SavedCard[]>([
    { id: "default-card", holderName: "Primary Card", last4: "4832", expiry: "12/29" },
  ]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [selectedCardId, setSelectedCardId] = useState<string>("default-card");
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [cardHolderInput, setCardHolderInput] = useState("");
  const [cardNumberInput, setCardNumberInput] = useState("");
  const [cardExpiryInput, setCardExpiryInput] = useState("");
  const [cardCvvInput, setCardCvvInput] = useState("");
  const [cardFormError, setCardFormError] = useState<string | null>(null);

  const subtotal = useMemo(() => {
    if (cartSelection && cartSelection.items.length > 0) {
      return cartSelection.items.reduce((sum, item) => sum + item.price, 0);
    }
    return 50;
  }, [cartSelection]);

  const currency = cartSelection ? "EGP" : "AED";

  const minDate = today;

  const isTimeDisabled = (slot: string) => {
    if (!selectedDate) return true;
    const now = new Date();
    const slotDate = getSlotDateTime(selectedDate, slot);
    const sameDay = selectedDate === today;
    return sameDay && slotDate.getTime() < now.getTime();
  };

  const isTimeBooked = (slot: string) => {
    if (!selectedDate) return false;
    return (bookedSlotsByDate[selectedDate] ?? []).includes(slot);
  };

  const resetCardForm = () => {
    setCardHolderInput("");
    setCardNumberInput("");
    setCardExpiryInput("");
    setCardCvvInput("");
    setCardFormError(null);
  };

  const openAddCardModal = () => {
    resetCardForm();
    setShowAddCardModal(true);
  };

  const closeAddCardModal = () => {
    setShowAddCardModal(false);
    setCardFormError(null);
  };

  const handleSaveCard = () => {
    const holder = cardHolderInput.trim();
    const numberDigits = cardNumberInput.replace(/\D/g, "");
    const cvvDigits = cardCvvInput.replace(/\D/g, "");
    const validExpiry = /^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiryInput);

    if (
      !holder ||
      numberDigits.length < 12 ||
      !validExpiry ||
      (cvvDigits.length !== 3 && cvvDigits.length !== 4)
    ) {
      setCardFormError("Enter valid card details before saving.");
      return;
    }

    const newCard: SavedCard = {
      id: `card-${Date.now()}`,
      holderName: holder,
      last4: numberDigits.slice(-4),
      expiry: cardExpiryInput,
    };

    setSavedCards((prev) => [...prev, newCard]);
    setPaymentMethod("card");
    setSelectedCardId(newCard.id);
    closeAddCardModal();
    resetCardForm();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? (NativeStatusBar.currentHeight || 20) + 4 : 0,
          paddingHorizontal: 20,
        }}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              if (step === 3) setStep(1);
              else router.back();
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#111" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 1 ? "Choose Date & Time" : step === 3 ? "Order Summary" : "Confirmed"}
          </Text>
          <View style={{ width: 25 }} />
        </View>

        {step === 1 && (
          <>
            <Calendar
              minDate={minDate}
              onDayPress={(day) => {
                setSelectedDate(day.dateString);
                setSelectedTime(null);
                setBookedSlotsByDate((prev) => {
                  if (prev[day.dateString]) return prev;
                  return {
                    ...prev,
                    [day.dateString]: createRandomBookedSlots(day.dateString, today),
                  };
                });
              }}
              markedDates={
                selectedDate
                  ? {
                      [selectedDate]: {
                        selected: true,
                        selectedColor: "#8B0000",
                      },
                    }
                  : {}
              }
              theme={{
                todayTextColor: "#8B0000",
                arrowColor: "#8B0000",
                selectedDayTextColor: "#fff",
                monthTextColor: "#111",
                textMonthFontWeight: "700",
                textDayFontWeight: "500",
                textDayHeaderFontWeight: "600",
              }}
              style={styles.calendar}
            />

            <Text style={styles.section}>Time</Text>
            <Text style={styles.timeLegend}>Red tint = booked, Gray = unavailable</Text>

            <FlatList
              data={timeSlots}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={refreshAvailability}
                  tintColor="#A33622"
                  colors={["#A33622"]}
                  progressBackgroundColor="#20202B"
                />
              }
              numColumns={3}
              keyExtractor={(i) => i}
              columnWrapperStyle={{ justifyContent: "space-between" }}
              renderItem={({ item }) => {
                const unavailable = isTimeDisabled(item);
                const booked = isTimeBooked(item);
                const disabled = unavailable || booked;
                const selected = selectedTime === item;

                return (
                  <TouchableOpacity
                    disabled={disabled}
                    onPress={() => setSelectedTime(item)}
                    style={[
                      styles.timeBox,
                      selected && styles.timeSelected,
                      unavailable && styles.timeDisabled,
                      booked && styles.timeBooked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.timeText,
                        selected && !disabled && { color: "#fff" },
                        unavailable && { color: "#aaa" },
                        booked && styles.timeBookedText,
                      ]}
                    >
                      {booked ? `${item}  Booked` : item}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              contentContainerStyle={{ paddingBottom: 120 }}
            />
          </>
        )}

        {step === 1 && selectedDate && selectedTime && (
          <View style={styles.bottomBtn}>
            <TouchableOpacity style={styles.bookBtn} onPress={() => setStep(3)}>
              <Text style={styles.bookText}>Book for {selectedTime}</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 3 && (
          <View style={{ flex: 1 }}>
            <Text style={styles.orderHeaderTitle}>Order</Text>

            <RefreshableScrollView
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.orderContainer}
            >
              <Text style={styles.reference}>
                Reference number: <Text style={styles.referenceNumber}>{referenceNumber}</Text>
              </Text>

              <View style={{ height: 14 }} />

              {cartSelection ? (
                <>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Station:</Text>
                    <Text style={styles.infoValue}>{cartSelection.shopName}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Branch:</Text>
                    <Text style={styles.infoValue}>{cartSelection.branchName}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Date & Time:</Text>
                    <Text style={styles.infoValue}>
                      {selectedDate} · {selectedTime}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Your Name:</Text>
                    <Text style={styles.infoValue}>Mohamed Ahmed</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Date & Time:</Text>
                    <Text style={styles.infoValue}>
                      {selectedDate} · {selectedTime}
                    </Text>
                  </View>
                </>
              )}

              <View style={styles.hr} />

              <Text style={[styles.section, { marginTop: 8 }]}>Payment summary</Text>

              {cartSelection &&
                cartSelection.items.map((item) => (
                  <View key={item.id} style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{item.title}</Text>
                    <Text style={styles.summaryValue}>
                      {currency} {item.price.toFixed(2)}
                    </Text>
                  </View>
                ))}

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {currency} {subtotal.toFixed(2)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Text style={styles.summaryLabel}>Service fee waived</Text>
                  <View style={styles.proBadge}>
                    <Text style={styles.proBadgeText}>PRO</Text>
                  </View>
                </View>
                <Text style={styles.summaryStruck}>{currency} 6.00</Text>
              </View>

              <View style={[styles.summaryRow, { marginTop: 6 }]}>
                <Text style={[styles.summaryLabel, { fontWeight: "800" }]}>Total amount</Text>
                <Text style={[styles.summaryValue, { fontWeight: "800" }]}>
                  {currency} {subtotal.toFixed(2)}
                </Text>
              </View>

              <View style={{ height: 18 }} />

              <Text style={[styles.section, { marginTop: 4 }]}>Payment</Text>

              <TouchableOpacity style={styles.payRow} onPress={() => setPaymentMethod("cash")}>
                <View style={styles.payLeft}>
                  <Ionicons name="cash-outline" size={20} color="#8B0000" />
                  <Text style={styles.payLabel}>Cash</Text>
                </View>
                <View style={[styles.radioOuter, paymentMethod === "cash" && styles.radioOuterActive]}>
                  {paymentMethod === "cash" ? <View style={styles.radioInner} /> : null}
                </View>
              </TouchableOpacity>

              {savedCards.map((card) => {
                const isSelected = paymentMethod === "card" && selectedCardId === card.id;
                return (
                  <TouchableOpacity
                    key={card.id}
                    style={[styles.payRow, isSelected && styles.cardSelected]}
                    onPress={() => {
                      setPaymentMethod("card");
                      setSelectedCardId(card.id);
                    }}
                  >
                    <View style={styles.payLeft}>
                      <Ionicons name="card-outline" size={20} color="#8B0000" />
                      <View>
                        <Text style={styles.payLabel}>{`**** ${card.last4}`}</Text>
                        <Text style={styles.payMeta}>{`${card.holderName}  Exp ${card.expiry}`}</Text>
                      </View>
                    </View>
                    <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                      {isSelected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity style={styles.payRow} onPress={openAddCardModal}>
                <View style={styles.payLeft}>
                  <Ionicons name="add-circle-outline" size={20} color="#8B0000" />
                  <Text style={styles.payLabel}>Add new card</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#8B0000" />
              </TouchableOpacity>

              <View style={{ height: 20 }} />

              <TouchableOpacity
                style={styles.payBtn}
                onPress={() => {
                  clearCartSelection();
                  setStep(4);
                }}
              >
                <Text style={styles.payBtnText}>
                  Pay {currency} {subtotal.toFixed(2)}
                </Text>
              </TouchableOpacity>

              <View style={{ height: 140 }} />
            </RefreshableScrollView>
          </View>
        )}

        {step === 4 && (
          <View style={styles.success}>
            <Ionicons name="checkmark-circle" size={80} color="#2F855A" />
            <Text style={styles.successTitle}>Booking Confirmed!</Text>

            <TouchableOpacity
              style={styles.homeBtn}
              onPress={() => {
                router.replace("/home");
              }}
            >
              <Text style={styles.homeText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        )}

        <Modal
          animationType="fade"
          transparent
          visible={showAddCardModal}
          onRequestClose={closeAddCardModal}
        >
          <KeyboardAvoidingView
            style={styles.modalBackdrop}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Add New Card</Text>
              <Text style={styles.modalSubtitle}>Enter your card details to save it.</Text>

              <Text style={styles.inputLabel}>Cardholder Name</Text>
              <TextInput
                placeholder="Name on card"
                placeholderTextColor="#999"
                style={styles.input}
                value={cardHolderInput}
                onChangeText={setCardHolderInput}
              />

              <Text style={styles.inputLabel}>Card Number</Text>
              <TextInput
                placeholder="1234 5678 9012 3456"
                placeholderTextColor="#999"
                keyboardType="number-pad"
                style={styles.input}
                value={cardNumberInput}
                onChangeText={(value) => setCardNumberInput(formatCardNumberInput(value))}
                maxLength={19}
              />

              <View style={styles.twoCols}>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>Expiry</Text>
                  <TextInput
                    placeholder="MM/YY"
                    placeholderTextColor="#999"
                    keyboardType="number-pad"
                    style={styles.input}
                    value={cardExpiryInput}
                    onChangeText={(value) => setCardExpiryInput(formatExpiryInput(value))}
                    maxLength={5}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.inputLabel}>CVV</Text>
                  <TextInput
                    placeholder="123"
                    placeholderTextColor="#999"
                    keyboardType="number-pad"
                    secureTextEntry
                    style={styles.input}
                    value={cardCvvInput}
                    onChangeText={(value) => setCardCvvInput(value.replace(/\D/g, "").slice(0, 4))}
                    maxLength={4}
                  />
                </View>
              </View>

              {cardFormError ? <Text style={styles.formError}>{cardFormError}</Text> : null}

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={closeAddCardModal}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCard}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 20,
  },
  calendar: {
    paddingVertical: 5,
    marginHorizontal: 10,
    marginVertical: 20,
    borderRadius: 16,
    elevation: 3,
  },
  section: {
    fontWeight: "700",
    margin: 15,
    fontSize: 17,
  },
  timeLegend: {
    marginHorizontal: 15,
    marginTop: -8,
    marginBottom: 10,
    fontSize: 12,
    color: "#6C707A",
    fontWeight: "600",
  },
  timeBox: {
    width: (width - 65) / 3,
    borderWidth: 1,
    borderColor: "#8B0000",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  timeSelected: {
    backgroundColor: "#8B0000",
  },
  timeDisabled: {
    borderColor: "#ddd",
    opacity: 0.4,
  },
  timeBooked: {
    borderColor: "#D89AA0",
    backgroundColor: "#FDECEE",
  },
  timeText: {
    color: "#8B0000",
    fontWeight: "700",
    fontSize: 12,
  },
  timeBookedText: {
    color: "#A5333C",
  },
  bottomBtn: {
    position: "absolute",
    bottom: 50,
    left: "20%",
    right: "20%",
  },
  bookBtn: {
    backgroundColor: "#8B0000",
    paddingVertical: 14,
    borderRadius: 20,
    alignItems: "center",
  },
  bookText: {
    color: "#fff",
    fontWeight: "800",
  },
  orderContainer: {
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 30,
  },
  orderHeaderTitle: {
    fontSize: 22,
    fontWeight: "800",
    marginTop: 6,
    marginBottom: 8,
  },
  reference: {
    color: "#333",
    marginTop: 6,
    fontSize: 12,
  },
  referenceNumber: { fontWeight: "700" },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  infoLabel: {
    color: "#333",
  },
  infoValue: {
    fontWeight: "700",
    color: "#111",
  },
  hr: {
    height: 1,
    backgroundColor: "#111",
    opacity: 0.15,
    marginVertical: 8,
    marginHorizontal: 6,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  summaryLabel: {
    color: "#333",
  },
  summaryValue: {
    color: "#111",
  },
  summaryStruck: {
    textDecorationLine: "line-through",
    color: "#777",
  },
  proBadge: {
    backgroundColor: "#8B0000",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  proBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  payRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  payLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  payLabel: {
    marginLeft: 12,
    fontWeight: "600",
  },
  payMeta: {
    marginLeft: 12,
    marginTop: 2,
    color: "#6B6F7A",
    fontSize: 12,
    fontWeight: "500",
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: {
    borderColor: "#8B0000",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#8B0000",
  },
  cardSelected: {
    borderColor: "#8B0000",
    borderWidth: 1.6,
    shadowColor: "#8B0000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  payBtn: {
    backgroundColor: "#8B0000",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginHorizontal: 8,
    marginTop: 8,
  },
  payBtnText: {
    color: "#fff",
    fontWeight: "800",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 17, 17, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#111",
  },
  modalSubtitle: {
    marginTop: 4,
    marginBottom: 12,
    fontSize: 13,
    color: "#666",
  },
  inputLabel: {
    marginTop: 6,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "700",
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#111",
    fontSize: 14,
    backgroundColor: "#fff",
  },
  twoCols: {
    flexDirection: "row",
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  formError: {
    color: "#B00020",
    fontSize: 12,
    marginTop: 10,
    fontWeight: "600",
  },
  modalActions: {
    marginTop: 16,
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d7d7d7",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#555",
    fontWeight: "700",
  },
  saveBtn: {
    flex: 1,
    backgroundColor: "#8B0000",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "800",
  },
  success: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginTop: 12,
  },
  homeBtn: {
    backgroundColor: "#8B0000",
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  homeText: {
    color: "#fff",
    fontWeight: "700",
  },
});