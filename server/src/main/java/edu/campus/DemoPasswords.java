package edu.campus;

import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Local presentation accounts only. Load-test users keep their separate configuration. */
final class DemoPasswords {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int ITERATIONS = 600000;

    static boolean demo(long id) { return id >= 1 && id <= 4; }

    static boolean matches(long id, String value, String stored) {
        if (!demo(id) || value == null || value.length() > 128) return false;
        if (stored == null) return !value.isBlank() && value.equals(System.getenv("DEMO_INITIAL_" + id));
        String[] pair = stored.split(":", -1);
        if (pair.length != 2) return false;
        byte[] salt = Base64.getDecoder().decode(pair[0]);
        return MessageDigest.isEqual(Base64.getDecoder().decode(pair[1]), derive(value, salt));
    }

    static String hash(String value) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return Base64.getEncoder().encodeToString(salt) + ":" +
               Base64.getEncoder().encodeToString(derive(value, salt));
    }

    private static byte[] derive(String value, byte[] salt) {
        PBEKeySpec spec = new PBEKeySpec(value.toCharArray(), salt, ITERATIONS, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("无法处理密码", e);
        } finally {
            spec.clearPassword();
        }
    }
}
