import razorpay
from app.config import RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET

class RazorpayService:
    def __init__(self):
        self.client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

    def create_order(self, amount: float, currency: str = "INR"):
        """
        Create a Razorpay order.
        Amount should be in the smallest currency unit (paise for INR).
        """
        data = {
            "amount": int(amount * 100),
            "currency": currency,
            "payment_capture": 1
        }
        order = self.client.order.create(data=data)
        return order

    def verify_signature(self, razorpay_order_id: str, razorpay_payment_id: str, razorpay_signature: str):
        """
        Verify the payment signature sent by frontend.
        """
        params_dict = {
            'razorpay_order_id': razorpay_order_id,
            'razorpay_payment_id': razorpay_payment_id,
            'razorpay_signature': razorpay_signature
        }
        try:
            self.client.utility.verify_payment_signature(params_dict)
            return True
        except Exception:
            return False

razorpay_service = RazorpayService()
