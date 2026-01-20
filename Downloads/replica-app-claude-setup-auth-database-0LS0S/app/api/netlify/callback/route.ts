import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  if (error) {
    console.error('Netlify OAuth error:', error);
    return NextResponse.redirect(`${origin}/?error=netlify_denied`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/?error=netlify_no_code`);
  }

  // Decode state
  let nextPath = '/';
  if (state) {
    try {
      const decoded = JSON.parse(Buffer.from(state, 'base64').toString());
      nextPath = decoded.next || '/';
    } catch (e) {
      console.error('Failed to decode state:', e);
    }
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!process.env.NETLIFY_CLIENT_ID || !process.env.NETLIFY_CLIENT_SECRET) {
    return NextResponse.redirect(
      `${origin}/?error=netlify_not_configured`
    );
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://api.netlify.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: process.env.NETLIFY_CLIENT_ID,
        client_secret: process.env.NETLIFY_CLIENT_SECRET,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/netlify/callback`,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('Token exchange failed:', errorData);
      return NextResponse.redirect(`${origin}/?error=netlify_token_failed`);
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token, token_type } = tokenData;

    // Get user info from Netlify
    const userResponse = await fetch('https://api.netlify.com/api/v1/user', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    let accountInfo: any = {};
    if (userResponse.ok) {
      const userData = await userResponse.json();
      accountInfo = {
        account_id: userData.id,
        account_slug: userData.slug,
        account_name: userData.full_name || userData.email,
        email: userData.email,
      };
    }

    // Upsert Netlify connection
    const { error: dbError } = await supabase
      .from('netlify_connections')
      .upsert({
        user_id: user.id,
        access_token,
        refresh_token: refresh_token || null,
        token_type: token_type || 'Bearer',
        ...accountInfo,
      }, {
        onConflict: 'user_id,account_id',
      });

    if (dbError) {
      console.error('Failed to save Netlify connection:', dbError);
      return NextResponse.redirect(`${origin}/?error=netlify_save_failed`);
    }

    return NextResponse.redirect(`${origin}${nextPath}?netlify=connected`);

  } catch (error) {
    console.error('Netlify OAuth error:', error);
    return NextResponse.redirect(`${origin}/?error=netlify_oauth_failed`);
  }
}