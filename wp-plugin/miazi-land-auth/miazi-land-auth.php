<?php
/**
 * Plugin Name: Miazi Land Auth
 * Description: ভূমি টুলকিট অ্যাপের লগইন — এই সাইটের ইউজারদের সাথে যুক্ত। REST: /wp-json/miazi-land/v1/{login,verify,logout}
 * Version: 1.0.0
 * Author: Advocate Nasher Uddin Miazi
 */
if (!defined('ABSPATH')) exit;

final class Miazi_Land_Auth {
	const META = 'miazi_land_tokens';
	const TTL  = 90 * DAY_IN_SECONDS;
	const MAX_TOKENS = 5;

	public static function init() {
		add_action('rest_api_init', [__CLASS__, 'routes']);
	}

	public static function routes() {
		register_rest_route('miazi-land/v1', '/login', [
			'methods' => 'POST', 'callback' => [__CLASS__, 'login'], 'permission_callback' => '__return_true',
		]);
		register_rest_route('miazi-land/v1', '/verify', [
			'methods' => 'POST', 'callback' => [__CLASS__, 'verify'], 'permission_callback' => '__return_true',
		]);
		register_rest_route('miazi-land/v1', '/logout', [
			'methods' => 'POST', 'callback' => [__CLASS__, 'logout'], 'permission_callback' => '__return_true',
		]);
	}

	private static function err($msg, $status) {
		return new WP_REST_Response(['message' => $msg], $status);
	}

	// একই IP থেকে ১৫ মিনিটে ১০ বার ভুল করলে সাময়িক বন্ধ
	private static function throttle_key() {
		$ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : 'x';
		return 'mla_fail_' . md5($ip);
	}

	public static function login(WP_REST_Request $req) {
		$tk = self::throttle_key();
		if ((int) get_transient($tk) >= 10) {
			return self::err('অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।', 429);
		}
		$u = sanitize_text_field((string) $req->get_param('username'));
		$p = (string) $req->get_param('password');
		if ($u === '' || $p === '') return self::err('ইমেইল ও পাসওয়ার্ড দিন।', 400);

		$user = wp_authenticate($u, $p); // ইউজারনেম বা ইমেইল দুটোই চলে
		if (is_wp_error($user)) {
			set_transient($tk, (int) get_transient($tk) + 1, 15 * MINUTE_IN_SECONDS);
			return self::err('ইমেইল/ইউজারনেম বা পাসওয়ার্ড ভুল।', 401);
		}
		delete_transient($tk);

		$token  = bin2hex(random_bytes(32));
		$tokens = get_user_meta($user->ID, self::META, true);
		$tokens = is_array($tokens) ? $tokens : [];
		$now = time();
		foreach ($tokens as $h => $exp) if ($exp < $now) unset($tokens[$h]); // মেয়াদোত্তীর্ণ বাদ
		while (count($tokens) >= self::MAX_TOKENS) { reset($tokens); unset($tokens[key($tokens)]); } // সবচেয়ে পুরনো বাদ
		$tokens[hash('sha256', $token)] = $now + self::TTL;
		update_user_meta($user->ID, self::META, $tokens);

		return new WP_REST_Response([
			'token' => $token,
			'display_name' => $user->display_name,
			'email' => $user->user_email,
		], 200);
	}

	private static function user_from_request(WP_REST_Request $req) {
		$h = $req->get_header('authorization');
		if (!$h || stripos($h, 'Bearer ') !== 0) return null;
		$token = trim(substr($h, 7));
		if (!preg_match('/^[a-f0-9]{64}$/', $token)) return null;
		$hash = hash('sha256', $token);
		$users = get_users(['meta_key' => self::META, 'meta_compare' => 'EXISTS', 'number' => 1000, 'fields' => 'ID']);
		foreach ($users as $uid) {
			$tokens = get_user_meta($uid, self::META, true);
			if (is_array($tokens) && isset($tokens[$hash]) && $tokens[$hash] >= time()) return [get_userdata($uid), $hash];
		}
		return null;
	}

	public static function verify(WP_REST_Request $req) {
		$r = self::user_from_request($req);
		if (!$r) return self::err('অবৈধ বা মেয়াদোত্তীর্ণ সেশন।', 401);
		return new WP_REST_Response(['display_name' => $r[0]->display_name, 'email' => $r[0]->user_email], 200);
	}

	public static function logout(WP_REST_Request $req) {
		$r = self::user_from_request($req);
		if ($r) {
			$tokens = get_user_meta($r[0]->ID, self::META, true);
			if (is_array($tokens)) { unset($tokens[$r[1]]); update_user_meta($r[0]->ID, self::META, $tokens); }
		}
		return new WP_REST_Response(['ok' => true], 200);
	}
}
Miazi_Land_Auth::init();
