import { Box, Container, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useContext } from 'react';
import { MediaQueryContext } from '../../contexts/MediaQueryContextProvider';
import { useCookieConsent } from '../../contexts/CookieConsentContext';
import theme from '../../themes';
import { Instagram, WhatsApp } from '@mui/icons-material';
import { responsiveStyles } from '../../styles/responsiveStyles';
import { PUBLIC_NAV_PAGES } from '../../constants/publicNavPages';
import {
	COMPANY_ADDRESS_LINE1,
	COMPANY_ADDRESS_LINE2,
	COMPANY_ADDRESS_LINE3,
	COMPANY_BRAND,
	COMPANY_NAME,
} from '../../constants/legalConstants';

const Footer = () => {
	const { isSmallScreen } = useContext(MediaQueryContext);
	const { openCookieConsent } = useCookieConsent();

	const fontFamilyLandingPage = "'Varela Round', 'Segoe UI', 'Arial', sans-serif !important";

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				alignItems: 'center',
				height: { xs: 'auto', sm: 'auto', md: 'auto' },
				minHeight: { xs: '300px', sm: 'auto' },
				backgroundColor: theme.bgColor?.primary,
				position: 'relative',
				bottom: 0,
				width: '100%',
				py: { xs: 3, sm: 3, md: 2 },
				backgroundImage: `radial-gradient(circle, rgba(52,73,94,0.3) 1px, transparent 1px)`,
				backgroundSize: '28px 28px',
			}}>
			<Container maxWidth='lg' sx={{ px: responsiveStyles.spacing.container }}>
				<Box
					sx={{
						display: 'flex',
						flexDirection: { xs: 'column', sm: 'row' },
						flexWrap: 'wrap',
						justifyContent: 'space-between',
						gap: { xs: 3, sm: 4 },
						width: '100%',
						px: { xs: 2, sm: 4, md: 5 },
					}}>
					<Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								mb: responsiveStyles.spacing.item,
								fontSize: responsiveStyles.typography.body2,
								fontFamily: fontFamilyLandingPage,
							}}>
							{COMPANY_BRAND}
						</Typography>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								fontSize: { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								fontFamily: fontFamilyLandingPage,
							}}>
							{COMPANY_ADDRESS_LINE1}
						</Typography>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								fontSize: { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								fontFamily: fontFamilyLandingPage,
							}}>
							{COMPANY_ADDRESS_LINE2}
						</Typography>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								fontSize: { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								fontFamily: fontFamilyLandingPage,
							}}>
							{COMPANY_ADDRESS_LINE3}
						</Typography>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								mt: 0.5,
								fontSize: { xs: '0.5rem', sm: '0.55rem', md: '0.6rem' },
								fontFamily: fontFamilyLandingPage,
							}}>
							{COMPANY_NAME}
						</Typography>

						<Box
							component='a'
							href='https://www.instagram.com/learnwithlondoner/'
							target='_blank'
							rel='noopener noreferrer'
							sx={{
								display: 'inline-block',
								mt: responsiveStyles.spacing.item,
							}}>
							<Instagram
								sx={{
									color: theme.textColor?.common.main,
									fontSize: { xs: '0.85rem', sm: '1rem', md: '1.25rem' },
								}}
							/>
						</Box>
					</Box>

					<Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								mb: responsiveStyles.spacing.item,
								fontSize: responsiveStyles.typography.body2,
								fontFamily: fontFamilyLandingPage,
							}}>
							İletişim
						</Typography>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								fontSize: { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								fontFamily: fontFamilyLandingPage,
							}}>
							info@adenacademy.co.uk
						</Typography>
						<Box
							component='a'
							href={`https://wa.me/447864813752?text=${encodeURIComponent('Feel free to ask us anything about our courses!')}`}
							target='_blank'
							rel='noopener noreferrer'
							sx={{
								display: 'flex',
								justifyContent: { xs: 'center', sm: 'left' },
								alignItems: 'center',
								mt: responsiveStyles.spacing.item,
								cursor: 'pointer',
							}}>
							<Typography
								variant='body2'
								sx={{
									color: theme.textColor?.common.main,
									fontSize: { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
									fontFamily: fontFamilyLandingPage,
								}}>
								WhatsApp
							</Typography>
							<WhatsApp
								sx={{
									ml: '0.25rem',
									color: theme.textColor?.greenSecondary.main,
									fontSize: { xs: '0.85rem', sm: '1rem', md: '1.25rem' },
								}}
							/>
						</Box>
					</Box>

					<Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								mb: responsiveStyles.spacing.item,
								fontSize: responsiveStyles.typography.body2,
								fontFamily: fontFamilyLandingPage,
							}}>
							Sayfalar
						</Typography>
						{PUBLIC_NAV_PAGES.map((page) => (
							<Typography
								key={page.path}
								component={Link}
								to={page.path}
								variant='body2'
								onClick={() => {
									window.scrollTo({ top: 0, behavior: 'smooth' });
								}}
								sx={{
									'color': theme.textColor?.common.main,
									'fontSize': { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
									'fontFamily': fontFamilyLandingPage,
									'display': 'block',
									'mb': '0.25rem',
									'textDecoration': 'none',
									'cursor': 'pointer',
									'&:hover': {
										textDecoration: 'underline',
									},
								}}>
								{page.label}
							</Typography>
						))}
					</Box>

					<Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
						<Typography
							variant='body2'
							sx={{
								color: theme.textColor?.common.main,
								mb: responsiveStyles.spacing.item,
								fontSize: responsiveStyles.typography.body2,
								fontFamily: fontFamilyLandingPage,
							}}>
							Kurumsal
						</Typography>
						<Typography
							component={Link}
							to='/cookie-policy'
							variant='body2'
							onClick={() => {
								window.scrollTo({ top: 0, behavior: 'smooth' });
							}}
							sx={{
								'color': theme.textColor?.common.main,
								'fontSize': { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								'fontFamily': fontFamilyLandingPage,
								'display': 'block',
								'mb': '0.25rem',
								'textDecoration': 'none',
								'cursor': 'pointer',
								'&:hover': {
									textDecoration: 'underline',
								},
							}}>
							Çerez Politikası
						</Typography>
						<Typography
							variant='body2'
							onClick={openCookieConsent}
							sx={{
								'color': theme.textColor?.common.main,
								'fontSize': { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								'fontFamily': fontFamilyLandingPage,
								'cursor': 'pointer',
								'mb': '0.25rem',
								'&:hover': {
									textDecoration: 'underline',
								},
							}}>
							Çerez Tercihleri
						</Typography>
						<Typography
							component={Link}
							to='/terms'
							variant='body2'
							onClick={() => {
								window.scrollTo({ top: 0, behavior: 'smooth' });
							}}
							sx={{
								'color': theme.textColor?.common.main,
								'fontSize': { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								'fontFamily': fontFamilyLandingPage,
								'display': 'block',
								'textDecoration': 'none',
								'cursor': 'pointer',
								'mb': '0.25rem',
								'&:hover': {
									textDecoration: 'underline',
								},
							}}>
							Kullanıcı Sözleşmesi
						</Typography>
						<Typography
							component={Link}
							to='/privacy-policy'
							variant='body2'
							onClick={() => {
								window.scrollTo({ top: 0, behavior: 'smooth' });
							}}
							sx={{
								'color': theme.textColor?.common.main,
								'fontSize': { xs: '0.65rem', sm: '0.85rem', md: '0.9rem' },
								'fontFamily': fontFamilyLandingPage,
								'display': 'block',
								'textDecoration': 'none',
								'cursor': 'pointer',
								'mb': '0.25rem',
								'&:hover': {
									textDecoration: 'underline',
								},
							}}>
							Gizlilik
						</Typography>
					</Box>
				</Box>
			</Container>

			<Box
				sx={{
					display: 'flex',
					justifyContent: 'center',
					position: 'absolute',
					bottom: 1,
					width: '100%',
				}}>
				<Typography
					sx={{
						fontSize: isSmallScreen ? '0.5rem' : '0.65rem',
						color: theme.textColor?.common.main,
						fontFamily: fontFamilyLandingPage,
					}}>
					&copy; {new Date().getFullYear()} Webnexia Software Solutions Ltd. Tüm hakları saklıdır.
				</Typography>
			</Box>
		</Box>
	);
};

export default Footer;
