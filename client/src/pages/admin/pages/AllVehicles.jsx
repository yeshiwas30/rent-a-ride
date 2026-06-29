import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { setEditData } from "../../../redux/adminSlices/actions";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import ModeEditOutlineIcon from "@mui/icons-material/ModeEditOutline";
import { Button } from "@mui/material";
import { Header } from "../components";
import toast, { Toaster } from "react-hot-toast";
import { DataGrid } from "@mui/x-data-grid";

import Box from "@mui/material/Box";
import { showVehicles } from "../../../redux/user/listAllVehicleSlice";
import {
  clearAdminVehicleToast,
} from "../../../redux/adminSlices/adminDashboardSlice/StatusSlice";

function AllVehicles() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { isAddVehicleClicked } = useSelector((state) => state.addVehicle);

  const [allVehicles, setVehicles] = useState([]);
  const { adminEditVehicleSuccess, adminAddVehicleSuccess, adminCrudError } =
    useSelector((state) => state.statusSlice);

  // show vehicles
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const res = await fetch("/api/admin/showVehicles", {
          method: "GET",
        });
        if (res.ok) {
          const data = await res.json();
          setVehicles(data);
          dispatch(showVehicles(data));
        }
      } catch (error) {
        console.log(error);
      }
    };
    fetchVehicles();
  }, [isAddVehicleClicked]);

  // delete a vehicle
  const handleDelete = async (vehicle_id) => {
    try {
      setVehicles(allVehicles.filter((cur) => cur._id !== vehicle_id));
      const res = await fetch(`/api/admin/deleteVehicle/${vehicle_id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("deleted", {
          duration: 800,
          style: {
            color: "white",
            background: "#c48080",
          },
        });
      }
    } catch (error) {
      console.log(error);
    }
  };

  // edit vehicles
  const handleEditVehicle = (vehicle_id) => {
    dispatch(setEditData({ _id: vehicle_id }));
    navigate(`/adminDashboard/editProducts?vehicle_id=${vehicle_id}`);
  };

  // ✅ 1. FIXED: Added columns to DataGrid configuration mapping for Model, Location, and District
  const columns = [
    {
      field: "image",
      headerName: "Image",
      width: 100,
      renderCell: (params) => (
        <img
          src={params.value}
          style={{
            width: "50px",
            height: "40px",
            borderRadius: "5px",
            objectFit: "cover",
          }}
          alt="vehicle"
        />
      ),
    },
    {
      field: "registeration_number",
      headerName: "Register Number",
      width: 130,
    },
    { field: "company", headerName: "Company", width: 120 },
    { field: "model", headerName: "Model/Name", width: 140 },
    { field: "location", headerName: "Location", width: 130 },
    { field: "district", headerName: "District", width: 120 },
    {
      field: "edit",
      headerName: "Edit",
      width: 90,
      renderCell: (params) => (
        <Button onClick={() => handleEditVehicle(params.row.id)}>
          <ModeEditOutlineIcon />
        </Button>
      ),
    },
    {
      field: "delete",
      headerName: "Delete",
      width: 90,
      renderCell: (params) => (
        <Button onClick={() => handleDelete(params.row.id)}>
          <DeleteForeverIcon />
        </Button>
      ),
    },
  ];

  // ✅ 2. FIXED: Maps directly to target document roots or populated target schema subdocuments safely
  const rows = allVehicles
    .filter(
      (vehicle) => vehicle.isDeleted === "false" || vehicle.isDeleted === false
    )
    .map((vehicle) => {
      // Handles fallbacks if variables exist nested inside populated subdocuments or directly on the root
      const companyVal = vehicle.company || vehicle.vehicleId?.company || "";
      const modelNameVal = vehicle.name || vehicle.model || vehicle.vehicleId?.model || vehicle.vehicleId?.name || "";
      const locationVal = vehicle.location || vehicle.vehicleId?.location || "";
      const districtVal = vehicle.district || vehicle.vehicleId?.district || "";
      const imgSource = vehicle.image ? vehicle.image[0] : (vehicle.vehicleId?.image ? vehicle.vehicleId.image[0] : "");

      return {
        id: vehicle._id,
        image: imgSource,
        registeration_number: vehicle.registeration_number || "N/A",
        company: companyVal,
        model: modelNameVal,
        location: locationVal,
        district: districtVal,
      };
    });

  // edit success
  useEffect(() => {
    if (adminEditVehicleSuccess) {
      toast.success("success");
    } else if (adminAddVehicleSuccess) {
      toast.success("success");
    } else if (adminCrudError) {
      toast.error("error");
    }
  }, [adminEditVehicleSuccess, adminAddVehicleSuccess, adminCrudError, dispatch]);

  useEffect(() => {
    const clearNotificationsTimeout = setTimeout(() => {
      dispatch(clearAdminVehicleToast());
    }, 3000);

    return () => clearTimeout(clearNotificationsTimeout);
  }, [adminEditVehicleSuccess, adminAddVehicleSuccess, adminCrudError, dispatch]);

  return (
    <>
      {adminEditVehicleSuccess ? <Toaster /> : ''}
      {adminAddVehicleSuccess ? <Toaster /> : ''}
      {adminCrudError ? <Toaster /> : ""}

      <div className="max-w-[1100px] mx-auto p-10">
        <Header title="All Vehicles" />
        <Box sx={{ height: 500, width: "100%", mt: 2 }}>
          <DataGrid
            rows={rows}
            columns={columns}
            initialState={{
              pagination: {
                paginationModel: {
                  pageSize: 8,
                },
              },
            }}
            pageSizeOptions={[8, 16]}
            checkboxSelection
            disableRowSelectionOnClick
            sx={{
              ".MuiDataGrid-columnSeparator": {
                display: "none",
              },
              "&.MuiDataGrid-root": {
                border: "none",
              },
            }}
          />
        </Box>
      </div>
    </>
  );
}

export default AllVehicles;