import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Box, Card, CardActionArea, Typography } from "@mui/material";

import icon from "./easy-screenshot-plus.png";

function ScreenshotCard() {
  return (
    <Card variant="outlined" sx={{ mt: 5 }}>
      <CardActionArea
        component="a"
        href="https://easyscreenshotplus.com/?utm_source=mdxdocs&utm_medium=referral&utm_campaign=related_tools&utm_content=homepage_card"
        target="_blank"
        rel="noopener noreferrer"
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2,
          p: { xs: 2, sm: 3 },
          color: "text.primary",
          textDecoration: "none",
          "&:hover": { textDecoration: "none" },
        }}
      >
        <img src={icon} width="48" height="48" alt="" />
        <Box sx={{ flex: 1 }}>
          <Typography component="h3" variant="h6">
            Annotate screenshots for your docs
          </Typography>
          <Typography component="div" variant="body2" color="text.secondary">
            Capture a page in Firefox, add arrows and labels, then
            save a PNG for your docs.
          </Typography>
        </Box>
        <Typography
          component="span"
          color="primary"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontWeight: 600 }}
        >
          Try Easy Screenshot Plus <ArrowForwardIcon fontSize="small" />
        </Typography>
      </CardActionArea>
    </Card>
  );
}

export default ScreenshotCard;
