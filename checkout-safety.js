(() => {
  const form = document.getElementById('orderForm');
  if (!form) return;

  form.addEventListener('submit', async event => {
    if (form.dataset.recorded === 'yes') return;
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    const note = document.getElementById('orderNote');
    const original = button.textContent;
    button.disabled = true;
    button.textContent = 'Recording delivery details…';
    if (note) note.textContent = 'Saving your delivery email before secure payment…';

    const data = Object.fromEntries(new FormData(form));
    data.product_title = form.dataset.productTitle || data.product;
    data.price = form.dataset.price || '';
    data.customer_email = data.email;
    data.customer_phone = data.phone;
    data.order_started_at = new Date().toISOString();
    data.page = location.href;
    data._subject = `New ${data.price} ${data.product_title} checkout — ${data.email}`;
    data._template = 'table';

    try {
      const response = await fetch('https://formsubmit.co/ajax/krishnanravindren9@gmail.com', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok || result.success === false) throw new Error('Order record failed');
      form.dataset.recorded = 'yes';
      button.textContent = 'Opening Razorpay securely…';
      if (note) note.textContent = 'Delivery details saved. Opening secure payment…';
      form.submit();
    } catch (error) {
      button.disabled = false;
      button.textContent = original;
      if (note) note.textContent = 'We could not securely record your delivery email. Please retry before paying.';
    }
  });
})();
