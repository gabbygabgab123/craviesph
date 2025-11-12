from flask import Flask, request, jsonify, render_template, redirect, url_for, session
from flask_mysqldb import MySQL
from flask_cors import CORS
import bcrypt
import smtplib
from email.message import EmailMessage
from datetime import datetime
from decimal import Decimal
import random
import os
import traceback
import time
import MySQLdb.cursors
from datetime import datetime
import json
import mysql.connector


app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)

app.secret_key = os.environ.get("SECRET_KEY", "craviesph_secret_key")

app.config["MYSQL_HOST"] = "127.0.0.1"
app.config["MYSQL_USER"] = "root"
app.config["MYSQL_PASSWORD"] = ""
app.config["MYSQL_DB"] = "craviesph_webdb"
app.config["MYSQL_CURSORCLASS"] = "DictCursor"

mysql = MySQL(app)

def _to_float(x):
    if isinstance(x, Decimal):
        return float(x)
    return x


def serialize_item(row):
    return {
        "id": row.get("id"),
        "order_id": row.get("order_id"),
        "product_name": row.get("product_name"),
        "quantity": int(row.get("quantity") or 0),
        "price": float(row.get("price") or 0),
        "image_url": row.get("image_url") or "",
    }

def serialize_order(row, items=None):
    out = {
        "id": row.get("id"),
        "user_id": row.get("user_id"),
        "customer_name": row.get("customer_name"),
        "phone": row.get("phone"),
        "email": row.get("email"),
        "address": row.get("address"),
        "barangay": row.get("barangay") or "N/A",  
        "city": row.get("city"),
        "province": row.get("province"),
        "zip_code": row.get("zip_code"),
        "subtotal": float(row.get("subtotal") or 0),
        "shipping_fee": float(row.get("shipping_fee") or 0),
        "total": float(row.get("total") or 0),
        "payment_method": row.get("payment_method"),
        "status": row.get("status"),
"order_date": (
    row.get("order_date").isoformat()
    if isinstance(row.get("order_date"), datetime)
    else (row.get("order_date") or "")
),

    }

    if items is not None:
        out["items"] = [serialize_item(it) for it in items]

    return out



EMAIL_ADDRESS = "christiangabriel018@gmail.com"
EMAIL_PASSWORD = "emfemnnzyqbhhnao" 
OTP_STORE = {}


def send_email(recipient, subject, body):
    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = EMAIL_ADDRESS
        msg["To"] = recipient
        msg.set_content(body)
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
            smtp.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
            smtp.send_message(msg)
        return True
    except Exception as e:
        print("EMAIL SEND ERROR:", e)
        return False



@app.after_request
def add_no_cache_headers(resp):
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0, private"
    resp.headers["Pragma"] = "no-cache"
    resp.headers["Expires"] = "0"
    return resp

PUBLIC_ENDPOINTS_FOR_USERS = {
    "home", "about", "contact", "order", "order_summary", "products", "view_order"
}

@app.before_request
def restrict_admin_to_admin_pages():
   
    if request.endpoint in (None, "static"):
        return
    if session.get("user_id") and session.get("role") == "admin":
        if request.endpoint in PUBLIC_ENDPOINTS_FOR_USERS:
            return redirect(url_for("admin_panel"))

@app.route("/forgot-password", methods=["POST"])
def forgot_password():
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        otp_input = (data.get("otp") or "").strip()
        new_password = (data.get("new_password") or "").strip()

        if not email or not otp_input or not new_password:
            return jsonify({"success": False, "message": "❌ Please fill all fields."}), 400

        valid_otp = OTP_STORE.get(email)
        if not valid_otp:
            return jsonify({"success": False, "message": "❌ No OTP found. Please request a new one."}), 400
        if otp_input != valid_otp:
            return jsonify({"success": False, "message": "❌ Invalid OTP. Please check the code sent to your email."}), 400

        OTP_STORE.pop(email, None)

        cur = mysql.connection.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", (email,))
        user = cur.fetchone()
        if not user:
            cur.close()
            return jsonify({"success": False, "message": "❌ Email not found."}), 404

        hashed_pw = bcrypt.hashpw(new_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        cur.execute("UPDATE users SET password=%s WHERE email=%s", (hashed_pw, email))
        mysql.connection.commit()
        cur.close()

        return jsonify({"success": True, "message": "✅ Password reset successfully! You can now log in."})
    except Exception as e:
        print("FORGOT_PASSWORD ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error resetting password."}), 500



@app.route("/")
def home():
    return render_template("index.html")


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/contact")
def contact():
    return render_template("contact.html")


@app.route("/order")
def order():
    if "user_id" not in session:
        return redirect(url_for("home"))
    return render_template("order.html")

@app.route("/products")
def products():
    return render_template("products.html")


@app.route("/view-order")
def view_order():
    return render_template("view-order.html")

@app.route("/logout")
def logout():
    session.clear()
    resp = redirect(url_for("home"))
    resp.set_cookie("session", "", expires=0)
    return resp

@app.route("/send-otp", methods=["POST"])
def send_otp():
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        if not email:
            return jsonify({"success": False, "message": "Email required."})

        otp = str(random.randint(100000, 999999))
        OTP_STORE[email] = otp

        sent = send_email(
            email,
            "Your CraviesPH Verification Code",
            f"""
Hi there 👋,

Your CraviesPH verification code is: {otp}

Please enter this code in the registration form to verify your email.

If you didn’t request this, just ignore this message.

— CraviesPH Team
""",
        )
        if sent:
            return jsonify({"success": True, "message": "✅ OTP sent successfully to your email!"})
        else:
            return jsonify({"success": False, "message": "❌ Failed to send OTP. Try again."})
    except Exception as e:
        print("SEND_OTP ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error sending OTP."}), 500


@app.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json(silent=True) or {}
        name = (data.get("name") or "").strip()
        email = (data.get("email") or "").strip().lower()
        password = (data.get("password") or "")
        otp_input = (data.get("otp") or "").strip()

        if not name or not email or not password or not otp_input:
            return jsonify({"success": False, "message": "Please fill all fields including OTP."}), 400

        valid_otp = OTP_STORE.get(email)
        if not valid_otp or otp_input != valid_otp:
            return jsonify({"success": False, "message": "❌ Invalid or missing OTP."}), 400

        OTP_STORE.pop(email, None)

        cur = mysql.connection.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", (email,))
        if cur.fetchone():
            cur.close()
            return jsonify({"success": False, "message": "❌ Email already registered!"}), 400

        hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        cur.execute("INSERT INTO users (name, email, password) VALUES (%s, %s, %s)", (name, email, hashed_pw))
        mysql.connection.commit()
        cur.close()

        return jsonify({"success": True, "message": "✅ Account created successfully! Please log in."})
    except Exception as e:
        print("REGISTER ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error during registration."}), 500


@app.route("/login", methods=["POST"])
def login():
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = (data.get("password") or "")

        if not email or not password:
            return jsonify({"success": False, "message": "Missing credentials."}), 400

        cur = mysql.connection.cursor()
        cur.execute("SELECT id, name, email, password, role FROM users WHERE email=%s", (email,))
        user = cur.fetchone()
        cur.close()

        if not user:
            return jsonify({"success": False, "message": "❌ Email not found!"})

        stored_hash = user["password"]
        if isinstance(stored_hash, bytes):
            stored_hash = stored_hash.decode("utf-8")

        if not bcrypt.checkpw(password.encode("utf-8"), stored_hash.encode("utf-8")):
            return jsonify({"success": False, "message": "❌ Incorrect password!"})

        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        session["user_email"] = user["email"]
        session["role"] = user.get("role", "user")

        redirect_url = url_for("admin_panel") if user.get("role") == "admin" else url_for("home")

        return jsonify({
            "success": True,
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "role": user.get("role", "user")
            },
            "redirect": redirect_url
        })

    except Exception as e:
        print("LOGIN ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error during login."}), 500

@app.route("/admin-panel")
def admin_panel():
    if "user_id" not in session or session.get("role") != "admin":
        return redirect(url_for("home"))
    return render_template("admin-panel.html", name=session.get("user_name"))



@app.route("/latest-order/<int:user_id>", methods=["GET"])
def get_latest_order(user_id):
    try:
        cur = mysql.connection.cursor()

        cur.execute(
            """
            SELECT * FROM orders
            WHERE user_id = %s
            ORDER BY order_date DESC, id DESC
            LIMIT 1
            """,
            (user_id,),
        )
        order = cur.fetchone()

        if not order:
            cur.close()
            return jsonify({"success": False, "message": "No order found for this user."}), 404

        cur.execute("SELECT * FROM order_items WHERE order_id = %s", (order["id"],))
        items = cur.fetchall()
        cur.close()

        order_data = serialize_order(order, items)
        return jsonify({"success": True, "order": order_data})
    except Exception as e:
        print("GET_LATEST_ORDER ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error fetching order."}), 500


@app.route("/order-history/<int:user_id>", methods=["GET"])
def order_history(user_id):
    try:
        cur = mysql.connection.cursor()

        cur.execute(
            """
            SELECT id, order_date, total, status, subtotal, shipping_fee
            FROM orders
            WHERE user_id = %s
            ORDER BY order_date DESC, id DESC
            """,
            (user_id,),
        )
        orders = cur.fetchall()
        cur.close()

        if not orders:
            return jsonify({"success": False, "message": "No order history found."}), 404

        for o in orders:
            if isinstance(o["order_date"], datetime):
                o["order_date"] = o["order_date"].isoformat()

        return jsonify({"success": True, "orders": orders})

    except Exception as e:
        print("ORDER_HISTORY ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error fetching order history."}), 500


@app.route("/get-order/<int:order_id>", methods=["GET"])
def get_order(order_id):
    try:
        cur = mysql.connection.cursor()
        cur.execute("SELECT * FROM orders WHERE id = %s", (order_id,))
        order = cur.fetchone()

        if not order:
            cur.close()
            return jsonify({"success": False, "message": "Order not found."}), 404

        cur.execute("SELECT * FROM order_items WHERE order_id = %s", (order_id,))
        items = cur.fetchall()
        cur.close()

        if not order.get("order_date"):
            order["order_date"] = datetime.now().isoformat()

        order_data = serialize_order(order, items)
        return jsonify({"success": True, "order": order_data})

    except Exception as e:
        print("GET_ORDER ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error fetching order."}), 500

@app.route("/admin-useraccount")
def admin_useraccount():
    if "user_id" not in session or session.get("role") != "admin":
        return redirect(url_for("home"))

    try:
        cur = mysql.connection.cursor()
        cur.execute("SELECT id, name, email, password FROM users WHERE role != 'admin'")
        users = cur.fetchall()
        cur.close()

        return render_template("admin-useraccount.html", name=session.get("user_name"), users=users)
    except Exception as e:
        print("ERROR FETCHING USERS:", e)
        return render_template("admin-useraccount.html", name=session.get("user_name"), users=[])
@app.route("/api/search_user")
def search_user():
    q = request.args.get("q", "").strip()
    role = request.args.get("role", "").strip()

    cur = mysql.connection.cursor()
    query = "SELECT id, name, email, password, role FROM users WHERE 1=1"
    params = []

    if q:
        query += " AND (name LIKE %s OR email LIKE %s)"
        params.extend([f"%{q}%", f"%{q}%"])

    if role:
        query += " AND role = %s"
        params.append(role)

    query += " ORDER BY id ASC"
    cur.execute(query, params)
    users = cur.fetchall()
    cur.close()

    return jsonify(users)

@app.route("/api/update_user", methods=["PUT"])
def update_user():
    try:
        data = request.get_json()
        user_id = data.get("id")
        name = data.get("name")
        email = data.get("email")
        password = data.get("password")
        role = data.get("role")

        cur = mysql.connection.cursor()

        if password:
            hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
            cur.execute("""
                UPDATE users
                SET name=%s, email=%s, password=%s, role=%s
                WHERE id=%s
            """, (name, email, hashed_pw, role, user_id))
        else:
            cur.execute("""
                UPDATE users
                SET name=%s, email=%s, role=%s
                WHERE id=%s
            """, (name, email, role, user_id))

        mysql.connection.commit()
        cur.close()
        return jsonify({"message": "User updated successfully!"})

    except Exception as e:
        print("❌ UPDATE_USER ERROR:", e)
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/order-summary')
def order_summary():
    if 'user_id' not in session:
        print("⚠️ User tried to access order-summary without login.")
        return redirect(url_for('home')) 
    user_name = session.get('user_name', '')
    user_email = session.get('email', '')
    user_phone = session.get('phone', '')

    return render_template(
        'order-summary.html',
        user_name=user_name,
        user_email=user_email,
        user_phone=user_phone
    )
@app.route("/place-order", methods=["POST"])
def place_order():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"success": False, "message": "No data received."}), 400

        user_id = session.get("user_id")
        customer_name = data.get("customer_name")
        phone = data.get("phone")
        email = data.get("email")
        address = data.get("address")
        province = data.get("province")
        city = data.get("city")
        barangay = data.get("barangay")
        zip_code = data.get("zip_code")
        payment_method = data.get("payment_method")
        subtotal = float(data.get("subtotal", 0))
        shipping_fee = float(data.get("shipping_fee", 0))
        total = float(data.get("total", 0))
        items = data.get("items", [])

        if not all([customer_name, phone, address, city, province, zip_code, payment_method]):
            return jsonify({"success": False, "message": "Please fill in all required fields."}), 400

        if not items:
            return jsonify({"success": False, "message": "No items found in order."}), 400
        cur = mysql.connection.cursor()
        cur.execute("""
            INSERT INTO orders (
                user_id, customer_name, phone, email, address,
                city, province, barangay, zip_code,
                subtotal, shipping_fee, total,
                payment_method, status, order_date
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
        """, (
            user_id, customer_name, phone, email, address,
            city, province, barangay, zip_code,
            subtotal, shipping_fee, total,
            payment_method, "Pending"
        ))

        order_id = cur.lastrowid 

        for item in items:
            cur.execute("""
                INSERT INTO order_items (order_id, product_name, quantity, price, image_url)
                VALUES (%s, %s, %s, %s, %s)
            """, (
                order_id,
                item.get("product_name"),
                int(item.get("quantity", 1)),
                float(item.get("price", 0)),
                item.get("image_url") or "",
            ))

            product_name = item.get("product_name")
            quantity = int(item.get("quantity", 1))

            cur.execute("SELECT monthly_sales FROM sales WHERE product_name = %s", (product_name,))
            sales_data = cur.fetchone()

            if sales_data:
                monthly_sales = sales_data["monthly_sales"]
            else:
                monthly_sales = [0] * 12 

            monthly_sales = json.loads(monthly_sales) if isinstance(monthly_sales, str) else monthly_sales

            current_month = datetime.now().month - 1  
            monthly_sales[current_month] += quantity

            if sales_data:
                cur.execute("UPDATE sales SET monthly_sales = %s WHERE product_name = %s", (json.dumps(monthly_sales), product_name))
            else:
                cur.execute("INSERT INTO sales (product_name, monthly_sales) VALUES (%s, %s)", (product_name, json.dumps(monthly_sales)))

        mysql.connection.commit()
        cur.close()

        print(f"✅ Order #{order_id} successfully saved with {len(items)} items.")
        return jsonify({"success": True, "message": "Order saved successfully!", "order_id": order_id})

    except Exception as e:
        print("❌ ERROR while saving order:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error while saving order."}), 500

@app.route("/receipt/<int:order_id>")
def receipt(order_id):
    try:
        cur = mysql.connection.cursor(MySQLdb.cursors.DictCursor)
        cur.execute("SELECT * FROM orders WHERE id = %s", [order_id])
        order = cur.fetchone()

        if not order:
            cur.close()
            return render_template("receipt.html", error="❌ Order not found.")
        cur.execute("SELECT * FROM order_items WHERE order_id = %s", [order_id])
        items = cur.fetchall()
        cur.close()
        if not items:
            items = []
        return render_template("receipt.html", order=order, items=items)

    except Exception as e:
        print("❌ RECEIPT ROUTE ERROR:", e)
        traceback.print_exc()
        return render_template("receipt.html", error="Server error loading receipt.")

from datetime import datetime

@app.route("/admin-order", methods=["GET", "POST"])
def admin_order():
    if "user_id" not in session or session.get("role") != "admin":
        return redirect(url_for("home"))

    try:
        filter_value = request.args.get('value', '') 
        status_filter = request.args.get('status', '') 
        search_query = request.args.get('search', '').strip()  

        query = """
            SELECT orders.id, orders.customer_name, orders.email, orders.phone, orders.total, 
                   orders.payment_method, orders.status, orders.order_date, 
                   GROUP_CONCAT(order_items.product_name) AS products
            FROM orders
            LEFT JOIN order_items ON orders.id = order_items.order_id
            WHERE (LOWER(orders.customer_name) LIKE LOWER(%s) 
                   OR LOWER(orders.email) LIKE LOWER(%s) 
                   OR orders.id LIKE %s)
        """
        search_params = [f"%{search_query}%", f"%{search_query}%", f"%{search_query}%"]

        if filter_value:
            query += " AND DATE(orders.order_date) = %s"
            search_params.append(filter_value)

        if status_filter:
            query += " AND orders.status = %s"
            search_params.append(status_filter)

        query += " GROUP BY orders.id ORDER BY orders.order_date DESC"
        cur = mysql.connection.cursor()
        cur.execute(query, search_params)
        orders = cur.fetchall()
        cur.close()

        return render_template("admin-order.html", name=session.get("user_name"), orders=orders, datetime=datetime)

    except Exception as e:
        print("❌ ADMIN_ORDER ERROR:", e)
        return render_template("admin-order.html", name=session.get("user_name"), orders=[])


@app.route('/admin-dashboard')
def admin_dashboard():
    return render_template('admin-dashboard.html')

@app.route("/admin-sales")
def admin_sales():
    if "user_id" not in session or session.get("role") != "admin":
        return redirect(url_for("home"))

    cur = mysql.connection.cursor()
    cur.execute("SELECT product_name, monthly_sales FROM sales")
    sales_data = cur.fetchall()
    cur.close()
    formatted_data = {}
    for row in sales_data:
        product_name = row["product_name"]
        monthly_sales = json.loads(row["monthly_sales"])
        formatted_data[product_name] = monthly_sales

    return render_template("admin-sales.html", name=session.get("user_name"), sales_data=json.dumps(formatted_data))

@app.route("/update-order-status", methods=["POST"])
def update_order_status():
    try:
        order_id = request.form.get("order_id") 
        status = request.form.get("status") 

        if not order_id or not status:
            return jsonify({"success": False, "message": "Invalid data provided"}), 400

        cur = mysql.connection.cursor()
        cur.execute("UPDATE orders SET status = %s WHERE id = %s", (status, order_id))
        mysql.connection.commit()

        cur.close()

        return jsonify({"success": True, "message": "Order status updated successfully!"})

    except Exception as e:
        print("❌ Error updating order status:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "Server error updating order status"}), 500
    
@app.route("/get-sales-data-by-date", methods=["GET"])
def get_sales_data_by_date():
    date = request.args.get('date')  
    month_str = request.args.get('month')  
    day_str = request.args.get('day') 
    
    print(f"Received date: {date}, month: {month_str}, day: {day_str}")
    
    if not date or not month_str or not day_str:
        return jsonify({"success": False, "message": "Missing required parameters: date, month, or day."}), 400

    try:
        selected_month = int(month_str) 
        selected_day = int(day_str)  
    except ValueError:
        return jsonify({"success": False, "message": "Invalid month or day value."}), 400

    cur = mysql.connection.cursor()
    query = """
        SELECT oi.product_name, SUM(oi.quantity) as total_sales
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE MONTH(o.order_date) = %s AND DAY(o.order_date) = %s  # Filter by selected month and day
        GROUP BY oi.product_name
    """
    
    cur.execute(query, (selected_month, selected_day))
    sales_data = cur.fetchall()
    cur.close()
    formatted_data = []
    for row in sales_data:
        formatted_data.append({
            'name': row['product_name'],
            'sales': [row['total_sales']],  
            'totalSales': row['total_sales'] * 114  
        })

    return jsonify(formatted_data)

@app.route("/search-orders", methods=["GET"])
def search_orders():
    search_query = request.args.get('search', '').strip() 
    user_id = request.args.get('userId')  

    if not search_query:
        return jsonify({"success": False, "message": "Search query is required."}), 400

    query = """
        SELECT orders.id, orders.order_date, orders.status, orders.total
        FROM orders
        LEFT JOIN order_items ON orders.id = order_items.order_id
        WHERE orders.user_id = %s
        AND (LOWER(orders.customer_name) LIKE LOWER(%s) 
             OR LOWER(orders.id) LIKE %s 
             OR LOWER(order_items.product_name) LIKE LOWER(%s))
        GROUP BY orders.id
        ORDER BY orders.order_date DESC
    """
    search_params = [user_id, f"%{search_query}%", f"%{search_query}%", f"%{search_query}%"]

    try:
        cur = mysql.connection.cursor()
        cur.execute(query, search_params)
        orders = cur.fetchall()
        cur.close()
        if not orders:
            return jsonify({"success": False, "message": "No orders found."}), 404

        return jsonify({"success": True, "orders": orders})

    except Exception as e:
        print("Error fetching orders:", e)
        return jsonify({"success": False, "message": "Server error fetching orders."}), 500
    
@app.route("/api/add_user", methods=["POST"])
def add_user():
    try:
        data = request.get_json()  
        name = data.get("name")
        email = data.get("email")
        password = data.get("password")
        role = data.get("role")

        if not name or not email or not password or not role:
            return jsonify({"success": False, "message": "❌ All fields are required!"}), 400

        hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

        cur = mysql.connection.cursor()
        cur.execute(
            "INSERT INTO users (name, email, password, role) VALUES (%s, %s, %s, %s)",
            (name, email, hashed_pw, role)
        )
        mysql.connection.commit()
        cur.close()

        return jsonify({"success": True, "message": "✅ User added successfully!"})

    except Exception as e:
        print("❌ ADD_USER ERROR:", e)
        traceback.print_exc()
        return jsonify({"success": False, "message": "❌ Server error while adding user."}), 500
    
if __name__ == "__main__":
    app.run(debug=True, port=5000)

