package com.pharmacy.management.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
@Getter
@Setter
public class PayHereConfig {

    @Value("${payhere.env:${PAYHERE_ENV:sandbox}}")
    private String env = "sandbox";

    @Value("${payhere.merchant-id:${PAYHERE_MERCHANT_ID:1229000}}")
    private String merchantId;

    @Value("${payhere.merchant-secret:${PAYHERE_MERCHANT_SECRET:4TxY7Z8SamplePayHereSecret}}")
    private String merchantSecret;

    @Value("${payhere.base-url:${PAYHERE_BASE_URL:}}")
    private String baseUrl;

    @Value("${payhere.notify-url:${PAYHERE_NOTIFY_URL:http://localhost:8080/api/payment/payhere/notify}}")
    private String notifyUrl;

    @Value("${payhere.return-url:${PAYHERE_RETURN_URL:}}")
    private String returnUrl;

    @Value("${payhere.cancel-url:${PAYHERE_CANCEL_URL:}}")
    private String cancelUrl;

    public boolean isSandbox() {
        if (env == null || env.isBlank()) {
            return true;
        }
        String normalized = env.trim().toLowerCase(java.util.Locale.ROOT);
        return !"live".equals(normalized) && !"production".equals(normalized);
    }

    public String getCheckoutUrl() {
        if (baseUrl != null && !baseUrl.isBlank()) {
            return baseUrl;
        }
        if (isSandbox()) {
            return "https://sandbox.payhere.lk/pay/checkout";
        }
        return "https://www.payhere.lk/pay/checkout";
    }

    public String getJavaScriptSdkUrl() {
        return "https://www.payhere.lk/lib/payhere.js";
    }
}
