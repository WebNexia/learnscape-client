import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import LandingPageLayout from '../components/landingPage/LandingPageLayout';

const base_url = import.meta.env.VITE_SERVER_BASE_URL;
const FONT = 'Varela Round';

export default function PaymentShortLinkPage() {
	const { code } = useParams();
	const navigate = useNavigate();
	const [status, setStatus] = useState<'loading' | 'error'>('loading');
	const [message, setMessage] = useState('Ödeme sayfasına yönlendiriliyorsunuz...');

	useEffect(() => {
		let cancelled = false;
		const openCheckout = async () => {
			if (!code) {
				setStatus('error');
				setMessage('Bu ödeme bağlantısı geçersiz.');
				return;
			}
			try {
				const response = await axios.get(`${base_url}/payments/short/${encodeURIComponent(code)}`);
				const checkoutUrl = String(response.data?.checkoutUrl || '');
				if (!/^https:\/\/(checkout|buy)\.stripe\.com\//i.test(checkoutUrl)) {
					throw new Error('Ödeme sayfası açılamadı.');
				}
				if (!cancelled) window.location.replace(checkoutUrl);
			} catch (error: any) {
				if (cancelled) return;
				setStatus('error');
				setMessage(error?.response?.data?.message || error?.message || 'Bu ödeme bağlantısı açılamadı.');
			}
		};
		void openCheckout();
		return () => {
			cancelled = true;
		};
	}, [code]);

	return (
		<LandingPageLayout>
			<Box
				sx={{
					minHeight: '60vh',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					px: 2,
					pt: { xs: '14vh', md: '16vh' },
					pb: 6,
					textAlign: 'center',
					bgcolor: '#f8fafc',
				}}>
				{status === 'loading' && <CircularProgress size={36} sx={{ mb: 2 }} />}
				<Typography sx={{ fontFamily: FONT, fontWeight: 700, fontSize: '1.35rem', color: '#0A1A2F', mb: 1 }}>
					{status === 'loading' ? 'Ödeme sayfası açılıyor' : 'Ödeme bağlantısı kullanılamıyor'}
				</Typography>
				<Typography sx={{ fontFamily: FONT, color: '#475569', maxWidth: 520, mb: 3, lineHeight: 1.6 }}>
					{message}
				</Typography>
				{status === 'error' && (
					<Button
						variant='contained'
						onClick={() => navigate('/')}
						sx={{
							fontFamily: FONT,
							textTransform: 'none',
							fontWeight: 600,
							px: 3,
							py: 1.1,
							borderRadius: 2,
							background: 'linear-gradient(135deg, #FF6B3D 0%, #ff7d55 100%)',
							'&:hover': { background: 'linear-gradient(135deg, #ff7d55 0%, #FF6B3D 100%)' },
						}}>
						Ana sayfa
					</Button>
				)}
			</Box>
		</LandingPageLayout>
	);
}
